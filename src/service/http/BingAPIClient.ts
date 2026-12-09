import APIClient from '@/service/http/APIClient';
import BingDateParser from '@/service/parser/BingDateParser';

interface BingAPIQueryStatsInterface {
    avgClickPosition: number;
    avgImpressionPosition: number;
    clicks: number;
    date: string;
    impressions: number;
    query: string;
}

interface BingAPITrafficInterface {
    clicks: number;
    date: string;
    impressions: number;
}

interface BingAPIRawQueryStatsInterface {
    AvgClickPosition: number;
    AvgImpressionPosition: number;
    Clicks: number;
    Date: string;
    Impressions: number;
    Query: string;
}

interface BingAPIRawTrafficInterface {
    Clicks: number;
    Date: string;
    Impressions: number;
}

const BASE_URL = 'https://ssl.bing.com/webmaster/api.svc/json';

export default class BingAPIClient extends APIClient {
    protected readonly apiKey: string;

    constructor(apiKey: string) {
        super();

        this.apiKey = apiKey;
    }

    protected async get<T>(method: string, parameters: Record<string, string>): Promise<T> {
        const query    = new URLSearchParams({...parameters, apikey: this.apiKey});
        const response = await this.requestJSON<{d: T | null}>(`${BASE_URL}/${method}?${query.toString()}`, {headers: {accept: 'application/json'}});

        return response.d ?? ([] as T);
    }

    /** Statistics of the top queries, Bing aggregates them in weekly buckets. */
    async getQueryStats(siteURL: string): Promise<BingAPIQueryStatsInterface[]> {
        const rows = await this.get<BingAPIRawQueryStatsInterface[]>('GetQueryStats', {siteUrl: siteURL});

        return rows.map((row) => ({
            avgClickPosition:      row.AvgClickPosition,
            avgImpressionPosition: row.AvgImpressionPosition,
            clicks:                row.Clicks,
            date:                  BingDateParser.parse(row.Date),
            impressions:           row.Impressions,
            query:                 row.Query,
        }));
    }

    /** Clicks and impressions per day. */
    async getRankAndTrafficStats(siteURL: string): Promise<BingAPITrafficInterface[]> {
        const rows = await this.get<BingAPIRawTrafficInterface[]>('GetRankAndTrafficStats', {siteUrl: siteURL});

        return rows.map((row) => ({clicks: row.Clicks, date: BingDateParser.parse(row.Date), impressions: row.Impressions}));
    }

    /** Verified sites of the account. */
    async getUserSites(): Promise<string[]> {
        const sites = await this.get<{IsVerified: boolean; Url: string}[]>('GetUserSites', {});

        return sites.filter((site) => site.IsVerified)
                    .map((site) => site.Url);
    }
}
