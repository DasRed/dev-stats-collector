import type GoogleServiceAccountAuth from '@/service/auth/GoogleServiceAccountAuth';
import APIClient from '@/service/http/APIClient';

interface GoogleCloudStorageObjectInterface {
    generation: string;
    name: string;
    updated: string;
}

const SCOPE    = 'https://www.googleapis.com/auth/devstorage.read_only';
const BASE_URL = 'https://storage.googleapis.com/storage/v1';

export default class GoogleCloudStorageAPIClient extends APIClient {
    protected readonly auth: GoogleServiceAccountAuth;

    constructor(auth: GoogleServiceAccountAuth) {
        super(60000);

        this.auth = auth;
    }

    async download(bucket: string, name: string): Promise<Uint8Array> {
        const response = await this.request(`${BASE_URL}/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(name)}?alt=media`, {headers: await this.headers()});

        return new Uint8Array(await response.arrayBuffer());
    }

    protected async headers(): Promise<Record<string, string>> {
        return {authorization: `Bearer ${await this.auth.getAccessToken([SCOPE])}`};
    }

    async listObjects(bucket: string, prefix: string): Promise<GoogleCloudStorageObjectInterface[]> {
        const result: GoogleCloudStorageObjectInterface[] = [];
        let pageToken: string | undefined;

        do {
            const query = new URLSearchParams({fields: 'items(name,generation,updated),nextPageToken', prefix});
            if (pageToken !== undefined) {
                query.set('pageToken', pageToken);
            }

            const response = await this.requestJSON<{items?: GoogleCloudStorageObjectInterface[]; nextPageToken?: string}>(`${BASE_URL}/b/${encodeURIComponent(bucket)}/o?${query.toString()}`, {headers: await this.headers()});
            result.push(...response.items ?? []);
            pageToken = response.nextPageToken;
        }
        while (pageToken !== undefined);

        return result;
    }
}
