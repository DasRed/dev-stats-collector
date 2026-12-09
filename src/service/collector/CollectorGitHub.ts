import type DeviceInterface from '@/model/DeviceInterface';
import type EntityInterface from '@/model/EntityInterface';
import type GitHubAPIRepositoryInterface from '@/model/github/GitHubAPIRepositoryInterface';
import type GitHubAPIWorkflowRunInterface from '@/model/github/GitHubAPIWorkflowRunInterface';
import type GitHubRunModelInterface from '@/model/github/GitHubRunModelInterface';
import Collector from '@/service/collector/Collector';
import Concurrency from '@/service/Concurrency';
import DayRange from '@/service/date/DayRange';
import type GitHubAPIClient from '@/service/http/GitHubAPIClient';
import type JSONFileStore from '@/service/JSONFileStore';
import type Logger from '@/service/Logger';
import Series from '@/service/series/Series';

interface CollectorGitHubConstructorOptionInterface {
    /** Milliseconds between two polls of the repositories with active runs. */
    activeInterval: number;
    client: GitHubAPIClient;
    days: number;
    fullScanInterval: number;
    hotRepositories: number;
    includeArchived: boolean;
    includeForks: boolean;
    includePrivate: boolean;
    interval: number;
    latestRuns: number;
    logger: Logger;
    store: JSONFileStore;
}

const ACTIVE_STATUSES     = ['in_progress', 'pending', 'queued', 'requested', 'waiting'];
const FAILED_CONCLUSIONS  = ['failure', 'startup_failure', 'timed_out'];
const RECENTLY_ACTIVE_MS  = 15 * 60 * 1000;
const STORE_KEY_RUNS      = 'github.runs';
const STORE_KEY_HISTORY   = 'github.repositoriesWithHistory';

/**
 * Polls the workflow runs of every own repository: the repositories with active runs every `activeInterval`, the
 * recently pushed repositories every `interval` and all repositories every `fullScanInterval` (scheduled runs, new
 * repositories).
 */
export default class CollectorGitHub extends Collector {
    protected readonly activeInterval: number;
    protected activeRepositories: Set<string>              = new Set();
    protected readonly client: GitHubAPIClient;
    protected readonly days: number;
    protected readonly fullScanInterval: number;
    protected readonly hotRepositories: number;
    protected readonly includeArchived: boolean;
    protected readonly includeForks: boolean;
    protected readonly includePrivate: boolean;
    protected lastFullScan: number                         = 0;
    protected lastHotScan: number                          = 0;
    protected readonly latestRuns: number;
    protected readonly logger: Logger;
    protected login: string | null                         = null;
    protected repositories: GitHubAPIRepositoryInterface[] = [];
    protected readonly store: JSONFileStore;

    constructor({activeInterval, client, days, fullScanInterval, hotRepositories, includeArchived, includeForks, includePrivate, interval, latestRuns, logger, store}: CollectorGitHubConstructorOptionInterface) {
        super('github', 'GitHub Actions', interval);

        this.activeInterval   = activeInterval;
        this.client           = client;
        this.days             = days;
        this.fullScanInterval = fullScanInterval;
        this.hotRepositories  = hotRepositories;
        this.includeArchived  = includeArchived;
        this.includeForks     = includeForks;
        this.includePrivate   = includePrivate;
        this.latestRuns       = latestRuns;
        this.logger           = logger;
        this.store            = store;
    }

    async collect(): Promise<EntityInterface[]> {
        const now      = Date.now();
        const fullScan = now - this.lastFullScan >= this.fullScanInterval || this.repositories.length === 0;

        if (this.login === null) {
            this.login = (await this.client.getAuthenticatedUser()).login;
        }
        if (fullScan) {
            this.repositories = (await this.client.getRepositories()).filter((repository) => this.isIncluded(repository));
        }

        const runs        = new Map(Object.entries(this.store.get<Record<string, GitHubRunModelInterface>>(STORE_KEY_RUNS, {})));
        const withHistory = new Set(this.store.get<string[]>(STORE_KEY_HISTORY, []));
        const since       = DayRange.shift(DayRange.today(), -this.days);
        const scan        = this.scanList(fullScan, runs, now);

        await Concurrency.map(scan, 4, async (repository) => {
            const initial = withHistory.has(repository.full_name) === false;
            const result  = await this.client.getWorkflowRuns(repository.full_name, initial ? {created: `>=${since}`, perPage: 100} : {perPage: 20});

            for (const run of result) {
                runs.set(String(run.id), CollectorGitHub.toModel(run));
            }
            withHistory.add(repository.full_name);
        });

        if (fullScan) {
            this.lastFullScan = now;
            this.logger.debug(`Full scan of ${scan.length} repositories`);
        }

        const limit     = this.client.rateLimit;
        const remaining = this.client.rateLimitRemaining;
        if (limit !== null && remaining !== null && remaining < limit * 0.1) {
            this.logger.warn(`GitHub rate limit almost used up: ${remaining} of ${limit} requests left`);
        }

        const known = new Set(this.repositories.map((repository) => repository.full_name));
        for (const [id, run] of runs) {
            const active = ACTIVE_STATUSES.includes(run.status ?? '');
            if (known.has(run.repository) === false || (active === false && run.createdAt.slice(0, 10) < since)) {
                runs.delete(id);
            }
        }

        this.activeRepositories = new Set([...runs.values()].filter((run) => ACTIVE_STATUSES.includes(run.status ?? '')).map((run) => run.repository));
        this.store.set(STORE_KEY_RUNS, Object.fromEntries(runs));
        this.store.set(STORE_KEY_HISTORY, [...withHistory].filter((name) => known.has(name)));

        return this.createEntities([...runs.values()], now);
    }

    protected createEntities(runs: GitHubRunModelInterface[], now: number): EntityInterface[] {
        const device: DeviceInterface = {id: 'github', model: 'GitHub Actions', name: 'GitHub Actions', url: `https://github.com/${this.login ?? ''}`};
        const sorted                  = [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const active                  = sorted.filter((run) => ACTIVE_STATUSES.includes(run.status ?? ''));
        const completed               = sorted.filter((run) => run.status === 'completed' && run.conclusion !== 'skipped' && run.conclusion !== 'cancelled');
        const succeeded               = completed.filter((run) => run.conclusion === 'success').length;
        const dates                   = DayRange.days(DayRange.today(), this.days);
        const total                   = new Map<string, number>();
        const success                 = new Map<string, number>();
        const failure                 = new Map<string, number>();

        for (const run of sorted) {
            const date = run.createdAt.slice(0, 10);
            total.set(date, (total.get(date) ?? 0) + 1);

            if (run.conclusion === 'success') {
                success.set(date, (success.get(date) ?? 0) + 1);
            }
            if (FAILED_CONCLUSIONS.includes(run.conclusion ?? '')) {
                failure.set(date, (failure.get(date) ?? 0) + 1);
            }
        }

        const latest = sorted[0];
        const series = Series.fromMap(total, dates);

        return [
            {
                attributes: {runs: active.map((run) => this.toAttribute(run))},
                device,
                icon:       'mdi:progress-clock',
                id:         'github_running',
                name:       'Running',
                stateClass: 'measurement',
                unit:       'runs',
                value:      active.length,
            },
            {
                attributes: {runs: sorted.slice(0, this.latestRuns).map((run) => this.toAttribute(run))},
                device,
                icon:       'mdi:source-branch-check',
                id:         'github_latest_runs',
                name:       'Latest runs',
                value:      latest === undefined ? null : CollectorGitHub.runState(latest),
            },
            {
                attributes: {
                    failed:         Series.sum(Series.fromMap(failure, dates)),
                    series_failure: Series.fromMap(failure, dates),
                    series_success: Series.fromMap(success, dates),
                },
                device,
                icon:       'mdi:chart-bar',
                id:         'github_runs',
                name:       `Runs ${this.days} days`,
                series,
                stateClass: 'measurement',
                unit:       'runs',
                value:      Series.sum(series),
            },
            {
                device,
                icon:       'mdi:check-decagram',
                id:         'github_success_rate',
                name:       `Success rate ${this.days} days`,
                precision:  0,
                stateClass: 'measurement',
                unit:       '%',
                value:      completed.length === 0 ? null : Math.round(succeeded / completed.length * 1000) / 10,
            },
            {
                attributes: {repositories: this.repositories.map((repository) => repository.name)},
                device,
                icon:       'mdi:source-repository-multiple',
                id:         'github_repositories',
                name:       'Repositories',
                stateClass: 'measurement',
                unit:       'repositories',
                value:      this.repositories.length,
            },
        ];
    }

    /** Recently pushed repositories plus every repository with an active or just finished run. */
    protected hotRepositoryList(runs: Map<string, GitHubRunModelInterface>, now: number): GitHubAPIRepositoryInterface[] {
        const names = new Set(this.repositories.slice(0, this.hotRepositories).map((repository) => repository.full_name));

        for (const run of runs.values()) {
            if (ACTIVE_STATUSES.includes(run.status ?? '') || now - Date.parse(run.updatedAt) < RECENTLY_ACTIVE_MS) {
                names.add(run.repository);
            }
        }

        return this.repositories.filter((repository) => names.has(repository.full_name));
    }

    protected isIncluded(repository: GitHubAPIRepositoryInterface): boolean {
        if (repository.archived && this.includeArchived === false) {
            return false;
        }
        if (repository.fork && this.includeForks === false) {
            return false;
        }

        return repository.private === false || this.includePrivate;
    }

    nextInterval(): number {
        return this.activeRepositories.size > 0 ? this.activeInterval : this.interval;
    }

    static runState(run: GitHubRunModelInterface): string {
        return run.status === 'completed' ? run.conclusion ?? 'unknown' : run.status ?? 'unknown';
    }

    /** All repositories on a full scan, the hot ones every `interval`, in between only those with active runs. */
    protected scanList(fullScan: boolean, runs: Map<string, GitHubRunModelInterface>, now: number): GitHubAPIRepositoryInterface[] {
        if (fullScan) {
            this.lastHotScan = now;

            return this.repositories;
        }

        if (now - this.lastHotScan >= this.interval || this.activeRepositories.size === 0) {
            this.lastHotScan = now;

            return this.hotRepositoryList(runs, now);
        }

        return this.repositories.filter((repository) => this.activeRepositories.has(repository.full_name));
    }

    protected toAttribute(run: GitHubRunModelInterface): Record<string, unknown> {
        const state    = CollectorGitHub.runState(run);
        const started  = run.startedAt === null ? null : Date.parse(run.startedAt);
        const finished = run.status === 'completed' ? Date.parse(run.updatedAt) : null;

        // active runs have no duration, a ticking value would change the state on every poll; the dashboard counts
        // the running time itself from started_at
        return {
            actor:            run.actor,
            branch:           run.branch,
            commit:           run.commit,
            duration_seconds: started === null || finished === null ? null : Math.max(0, Math.round((finished - started) / 1000)),
            event:            run.event,
            repository:       run.repository.split('/')[1] ?? run.repository,
            run_number:       run.runNumber,
            started_at:       run.startedAt,
            state,
            title:            run.title,
            updated_at:       run.updatedAt,
            url:              run.url,
            workflow:         run.workflow,
        };
    }

    static toModel(run: GitHubAPIWorkflowRunInterface): GitHubRunModelInterface {
        return {
            actor:      run.actor?.login ?? null,
            branch:     run.head_branch,
            commit:     run.head_commit?.message.split('\n')[0] ?? null,
            conclusion: run.conclusion,
            createdAt:  run.created_at,
            event:      run.event,
            id:         run.id,
            repository: run.repository.full_name,
            runNumber:  run.run_number,
            startedAt:  run.run_started_at,
            status:     run.status,
            title:      run.display_title,
            updatedAt:  run.updated_at,
            url:        run.html_url,
            workflow:   run.name ?? run.path,
        };
    }
}
