import AggregateEnum from '@/enum/AggregateEnum';
import type DeviceInterface from '@/model/DeviceInterface';
import type EntityInterface from '@/model/EntityInterface';
import Collector from '@/service/collector/Collector';
import CollectorGitHub from '@/service/collector/CollectorGitHub';
import DayRange from '@/service/date/DayRange';
import GitHubRepositoryParser from '@/service/GitHubRepositoryParser';
import type GitHubAPIClient from '@/service/http/GitHubAPIClient';
import type NPMAPIClient from '@/service/http/NPMAPIClient';
import type Logger from '@/service/Logger';
import Series from '@/service/series/Series';
import Slug from '@/service/Slug';

interface CollectorNPMConstructorOptionInterface {
    client: NPMAPIClient;
    days: number;
    /** Without a GitHub client there is no publish status. */
    gitHubClient: GitHubAPIClient | null;
    interval: number;
    logger: Logger;
    packages: string[];
    publishBranch: string;
    publishWorkflow: string;
}

export default class CollectorNPM extends Collector {
    protected readonly client: NPMAPIClient;
    protected readonly days: number;
    protected readonly gitHubClient: GitHubAPIClient | null;
    protected readonly logger: Logger;
    protected readonly packages: string[];
    protected readonly publishBranch: string;
    protected readonly publishWorkflow: string;

    constructor({client, days, gitHubClient, interval, logger, packages, publishBranch, publishWorkflow}: CollectorNPMConstructorOptionInterface) {
        super('npm', 'npm', interval);

        this.client          = client;
        this.days            = days;
        this.gitHubClient    = gitHubClient;
        this.logger          = logger;
        this.packages        = packages;
        this.publishBranch   = publishBranch;
        this.publishWorkflow = publishWorkflow;
    }

    async collect(): Promise<EntityInterface[]> {
        const entities: EntityInterface[] = [];

        for (const name of this.packages) {
            entities.push(...await this.collectPackage(name));
        }

        return entities;
    }

    protected async collectPackage(name: string): Promise<EntityInterface[]> {
        const slug                    = Slug.create(name);
        const device: DeviceInterface = {id: `npm_${slug}`, model: 'npm package', name: `npm ${name}`, url: `https://www.npmjs.com/package/${name}`};

        // npm publishes a day in the course of the following day, until then the API answers 0 for it; the period
        // therefore ends with the last day with downloads, as long as that is not older than three days
        const yesterday = DayRange.shift(DayRange.today(), -1);
        const downloads = await this.client.getDownloads(name, DayRange.shift(yesterday, -(this.days + 2)), yesterday);
        const values    = new Map(downloads.downloads.map((entry) => [entry.day, entry.downloads]));
        const lastDate  = Series.latestDate([...values.entries()].filter(([, value]) => value > 0).map(([date]) => date));
        const end       = lastDate !== null && lastDate >= DayRange.shift(yesterday, -3) ? lastDate : yesterday;
        const series    = Series.fromMap(values, DayRange.days(end, this.days));

        const packument  = await this.client.getPackument(name);
        const version    = packument['dist-tags']?.latest ?? null;
        const published  = version === null ? null : packument.time?.[version] ?? null;
        const repository = GitHubRepositoryParser.parse(packument.repository);

        const entities: EntityInterface[] = [
            {
                aggregate:  AggregateEnum.NPM_DOWNLOADS,
                attributes: {last_date: end},
                device,
                icon:       'mdi:download',
                id:         `npm_${slug}_downloads`,
                name:       `Downloads ${this.days} days`,
                series,
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.sum(series),
            },
            {
                device,
                icon:       'mdi:download',
                id:         `npm_${slug}_downloads_7d`,
                name:       'Downloads 7 days',
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.sumLast(series, 7),
            },
            {
                attributes: {date: Series.last(series)?.date ?? null},
                device,
                icon:       'mdi:download',
                id:         `npm_${slug}_downloads_day`,
                name:       'Downloads last day',
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.last(series)?.value ?? null,
            },
            {
                attributes: {published_at: published, repository},
                device,
                icon:       'mdi:tag',
                id:         `npm_${slug}_version`,
                name:       'Version',
                value:      version,
            },
            {
                device,
                deviceClass: 'timestamp',
                icon:        'mdi:calendar-clock',
                id:          `npm_${slug}_published`,
                name:        'Published',
                value:       published,
            },
        ];

        if (this.gitHubClient !== null && repository !== null) {
            entities.push(await this.createPublishEntity(device, slug, repository));
        }

        return entities;
    }

    /** State of the last run of the release workflow on the release branch, e.g. "success", "failure" or "in_progress". */
    protected async createPublishEntity(device: DeviceInterface, slug: string, repository: string): Promise<EntityInterface> {
        const entity: EntityInterface = {
            attributes: {repository, workflow: this.publishWorkflow},
            device,
            icon:       'mdi:package-up',
            id:         `npm_${slug}_publish`,
            name:       'Publish',
            value:      null,
        };

        try {
            const runs = await this.gitHubClient?.getWorkflowRuns(repository, {branch: this.publishBranch, perPage: 30}) ?? [];
            const run  = runs.find((candidate) => candidate.name === this.publishWorkflow);
            if (run === undefined) {
                return entity;
            }

            const model  = CollectorGitHub.toModel(run);
            entity.value = CollectorGitHub.runState(model);
            entity.attributes = {
                ...entity.attributes,
                commit:     model.commit,
                started_at: model.startedAt,
                updated_at: model.updatedAt,
                url:        model.url,
            };
        }
        catch (error) {
            this.logger.warn(`Could not read the workflow runs of ${repository}`, error);
        }

        return entity;
    }
}
