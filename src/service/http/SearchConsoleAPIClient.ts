import type GoogleServiceAccountAuth from '@/service/auth/GoogleServiceAccountAuth';
import APIClient from '@/service/http/APIClient';

interface SearchConsoleAPIQueryInterface {
    dataState?: 'all' | 'final';
    dimensions: string[];
    endDate: string;
    rowLimit?: number;
    startDate: string;
}

interface SearchConsoleAPIRowInterface {
    clicks: number;
    ctr: number;
    impressions: number;
    keys: string[];
    position: number;
}

const SCOPE    = 'https://www.googleapis.com/auth/webmasters.readonly';
const BASE_URL = 'https://www.googleapis.com/webmasters/v3';

export default class SearchConsoleAPIClient extends APIClient {
    protected readonly auth: GoogleServiceAccountAuth;

    constructor(auth: GoogleServiceAccountAuth) {
        super();

        this.auth = auth;
    }

    /** Every property the service account was added to as user. */
    async getSites(): Promise<string[]> {
        const response = await this.requestJSON<{siteEntry?: {permissionLevel: string; siteUrl: string}[]}>(`${BASE_URL}/sites`, {headers: await this.headers()});

        return (response.siteEntry ?? []).filter((entry) => entry.permissionLevel !== 'siteUnverifiedUser')
                                         .map((entry) => entry.siteUrl);
    }

    protected async headers(): Promise<Record<string, string>> {
        return {authorization: `Bearer ${await this.auth.getAccessToken([SCOPE])}`};
    }

    async query(siteURL: string, query: SearchConsoleAPIQueryInterface): Promise<SearchConsoleAPIRowInterface[]> {
        const response = await this.requestJSON<{rows?: SearchConsoleAPIRowInterface[]}>(`${BASE_URL}/sites/${encodeURIComponent(siteURL)}/searchAnalytics/query`, {
            body:    JSON.stringify(query),
            headers: {...await this.headers(), 'content-type': 'application/json'},
            method:  'POST',
        });

        return response.rows ?? [];
    }
}
