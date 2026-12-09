import type ITunesLookupResultInterface from '@/model/appstore/ITunesLookupResultInterface';
import APIClient from '@/service/http/APIClient';

/** Public iTunes Search API, the only source for the average rating of an app (per storefront). */
export default class ITunesLookupAPIClient extends APIClient {
    async lookup(ids: string[], country: string): Promise<Map<string, ITunesLookupResultInterface>> {
        if (ids.length === 0) {
            return new Map();
        }

        const query    = new URLSearchParams({country, id: ids.join(',')});
        const response = await this.requestJSON<{results: ITunesLookupResultInterface[]}>(`https://itunes.apple.com/lookup?${query.toString()}`);

        return new Map(response.results.map((result) => [String(result.trackId), result]));
    }
}
