import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import LogLevelEnum from '@/enum/LogLevelEnum';
import type GitHubAPIRepositoryInterface from '@/model/github/GitHubAPIRepositoryInterface';
import type GitHubAPIWorkflowRunInterface from '@/model/github/GitHubAPIWorkflowRunInterface';
import CollectorGitHub from '@/service/collector/CollectorGitHub';
import DayRange from '@/service/date/DayRange';
import type GitHubAPIClient from '@/service/http/GitHubAPIClient';
import JSONFileStore from '@/service/JSONFileStore';
import Logger from '@/service/Logger';

function repository(name: string, extra: Partial<GitHubAPIRepositoryInterface> = {}): GitHubAPIRepositoryInterface {
    return {archived: false, fork: false, full_name: `DasRed/${name}`, html_url: '', name, owner: {login: 'DasRed'}, private: false, pushed_at: null, ...extra};
}

function run(id: number, name: string, status: string, conclusion: string | null, createdAt: string): GitHubAPIWorkflowRunInterface {
    return {
        actor:          {login: 'DasRed'},
        conclusion,
        created_at:     createdAt,
        display_title:  'feat: something',
        event:          'push',
        head_branch:    'main',
        head_commit:    {message: 'feat: something\n\nbody'},
        html_url:       `https://github.com/DasRed/${name}/actions/runs/${id}`,
        id,
        name:           'CI/CD',
        path:           '.github/workflows/ci.yml',
        repository:     {full_name: `DasRed/${name}`, name},
        run_attempt:    1,
        run_number:     id,
        run_started_at: createdAt,
        status,
        updated_at:     createdAt,
    };
}

function createClient(repositories: GitHubAPIRepositoryInterface[], runs: GitHubAPIWorkflowRunInterface[]): GitHubAPIClient {
    return {
        getAuthenticatedUser: async () => ({login: 'DasRed'}),
        getRepositories:      async () => repositories,
        getWorkflowRuns:      async (fullName: string) => runs.filter((entry) => entry.repository.full_name === fullName),
        rateLimit:            5000,
        rateLimitRemaining:   4990,
    } as unknown as GitHubAPIClient;
}

function createCollector(client: GitHubAPIClient): CollectorGitHub {
    const logger = new Logger(LogLevelEnum.ERROR);

    return new CollectorGitHub({
        activeInterval:   5000,
        client,
        days:             30,
        fullScanInterval: 300000,
        hotRepositories:  10,
        includeArchived:  false,
        includeForks:     false,
        includePrivate:   true,
        interval:         30000,
        latestRuns:       5,
        logger,
        store:            new JSONFileStore(join(mkdtempSync(join(tmpdir(), 'dsc-')), 'store.json'), logger),
    });
}

describe('CollectorGitHub', () => {
    it('reports running and latest runs over all repositories, without archived repositories and forks', async () => {
        const today  = DayRange.today();
        const client = createClient(
            [repository('backrest-mcp'), repository('js-bbcode-parser'), repository('old', {archived: true}), repository('fork', {fork: true})],
            [
                run(1, 'backrest-mcp', 'completed', 'success', `${DayRange.shift(today, -2)}T10:00:00Z`),
                run(2, 'js-bbcode-parser', 'completed', 'failure', `${DayRange.shift(today, -1)}T10:00:00Z`),
                run(3, 'backrest-mcp', 'in_progress', null, `${today}T00:00:01Z`),
                run(4, 'old', 'in_progress', null, `${today}T00:00:01Z`),
            ],
        );

        const entities = await createCollector(client).collect();
        const byId     = new Map(entities.map((entity) => [entity.id, entity]));

        expect(byId.get('github_running')?.value).toBe(1);
        expect(byId.get('github_latest_runs')?.value).toBe('in_progress');
        expect((byId.get('github_latest_runs')?.attributes?.runs as {repository: string; state: string}[]).map((entry) => `${entry.repository}:${entry.state}`))
            .toEqual(['backrest-mcp:in_progress', 'js-bbcode-parser:failure', 'backrest-mcp:success']);
        expect(byId.get('github_runs')?.value).toBe(3);
        expect(byId.get('github_success_rate')?.value).toBe(50);
        expect(byId.get('github_repositories')?.value).toBe(2);
        expect(byId.has('github_token_expiration')).toBe(false);
        expect((byId.get('github_running')?.attributes?.runs as {duration_seconds: number | null}[])[0]?.duration_seconds).toBeNull();
    });

    it('polls faster while a run is active', async () => {
        const today     = DayRange.today();
        const runs      = [run(1, 'backrest-mcp', 'in_progress', null, `${today}T00:00:01Z`)];
        const collector = createCollector(createClient([repository('backrest-mcp')], runs));

        expect(collector.nextInterval()).toBe(30000);

        await collector.collect();
        expect(collector.nextInterval()).toBe(5000);

        runs[0] = run(1, 'backrest-mcp', 'completed', 'success', `${today}T00:00:01Z`);
        await collector.collect();
        expect(collector.nextInterval()).toBe(30000);
    });

    it('maps the state of a run', () => {
        expect(CollectorGitHub.runState(CollectorGitHub.toModel(run(1, 'a', 'completed', 'success', '2026-12-01T00:00:00Z')))).toBe('success');
        expect(CollectorGitHub.runState(CollectorGitHub.toModel(run(1, 'a', 'queued', null, '2026-12-01T00:00:00Z')))).toBe('queued');
        expect(CollectorGitHub.toModel(run(1, 'a', 'queued', null, '2026-12-01T00:00:00Z')).commit).toBe('feat: something');
    });
});
