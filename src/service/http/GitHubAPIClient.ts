import type GitHubAPIRepositoryInterface from '@/model/github/GitHubAPIRepositoryInterface';
import type GitHubAPIWorkflowRunInterface from '@/model/github/GitHubAPIWorkflowRunInterface';
import APIClient from '@/service/http/APIClient';

interface GitHubAPIClientRunOptionInterface {
    branch?: string;
    /** Filter of the API, e.g. ">=2026-11-01". */
    created?: string;
    event?: string;
    perPage: number;
}

interface CacheEntryInterface {
    body: unknown;
    etag: string;
}

const BASE_URL = 'https://api.github.com';

/**
 * Conditional requests with ETag: a 304 response does not count against the rate limit, so polling many
 * repositories every few seconds stays cheap.
 */
export default class GitHubAPIClient extends APIClient {
    protected readonly cache: Map<string, CacheEntryInterface> = new Map();
    protected rateLimitRemainingValue: number | null          = null;
    protected rateLimitValue: number | null                   = null;
    protected readonly token: string;

    get rateLimit(): number | null {
        return this.rateLimitValue;
    }

    get rateLimitRemaining(): number | null {
        return this.rateLimitRemainingValue;
    }

    constructor(token: string) {
        super();

        this.token = token;
    }

    protected async get<T>(path: string): Promise<T> {
        const cached  = this.cache.get(path);
        const headers: Record<string, string> = {
            'accept':               'application/vnd.github+json',
            'authorization':        `Bearer ${this.token}`,
            'user-agent':           'dev-stats-collector',
            'x-github-api-version': '2022-11-28',
        };
        if (cached !== undefined) {
            headers['if-none-match'] = cached.etag;
        }

        const response = await this.request(`${BASE_URL}${path}`, {headers}, [304]);
        this.readHeaders(response.headers);

        if (response.status === 304 && cached !== undefined) {
            return cached.body as T;
        }

        const body = await response.json() as T;
        const etag = response.headers.get('etag');
        if (etag !== null) {
            this.cache.set(path, {body, etag});
        }

        return body;
    }

    async getAuthenticatedUser(): Promise<{login: string}> {
        return this.get<{login: string}>('/user');
    }

    /** Every repository owned by the authenticated user, most recently pushed first. */
    async getRepositories(): Promise<GitHubAPIRepositoryInterface[]> {
        const result: GitHubAPIRepositoryInterface[] = [];

        for (let page = 1; page <= 20; page++) {
            const repositories = await this.get<GitHubAPIRepositoryInterface[]>(`/user/repos?affiliation=owner&sort=pushed&per_page=100&page=${page}`);
            result.push(...repositories);

            if (repositories.length < 100) {
                break;
            }
        }

        return result;
    }

    async getWorkflowRuns(fullName: string, {branch, created, event, perPage}: GitHubAPIClientRunOptionInterface): Promise<GitHubAPIWorkflowRunInterface[]> {
        const query = new URLSearchParams({per_page: String(perPage)});
        if (branch !== undefined) {
            query.set('branch', branch);
        }
        if (created !== undefined) {
            query.set('created', created);
        }
        if (event !== undefined) {
            query.set('event', event);
        }

        const response = await this.get<{workflow_runs: GitHubAPIWorkflowRunInterface[]}>(`/repos/${fullName}/actions/runs?${query.toString()}`);

        return response.workflow_runs;
    }

    protected readHeaders(headers: Headers): void {
        const limit     = headers.get('x-ratelimit-limit');
        const remaining = headers.get('x-ratelimit-remaining');

        if (limit !== null) {
            this.rateLimitValue = Number(limit);
        }
        if (remaining !== null) {
            this.rateLimitRemainingValue = Number(remaining);
        }
    }
}
