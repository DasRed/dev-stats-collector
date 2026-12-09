import {gunzipSync} from 'node:zlib';
import AppStoreReportStatusEnum from '@/enum/AppStoreReportStatusEnum';
import type AppStoreAppModelInterface from '@/model/appstore/AppStoreAppModelInterface';
import type AppStoreConnectAuth from '@/service/auth/AppStoreConnectAuth';
import APIClient from '@/service/http/APIClient';

interface AppStoreConnectAPIAppInterface {
    attributes: {bundleId: string; name: string; sku: string};
    id: string;
}

interface AppStoreConnectAPISalesReportInterface {
    status: AppStoreReportStatusEnum;
    tsv: string;
}

const BASE_URL = 'https://api.appstoreconnect.apple.com/v1';

/** Sales reports need a team key (not an individual key) with the role Sales, Finance or Admin. */
export default class AppStoreConnectAPIClient extends APIClient {
    protected readonly auth: AppStoreConnectAuth;

    constructor(auth: AppStoreConnectAuth) {
        super();

        this.auth = auth;
    }

    async getApps(): Promise<AppStoreAppModelInterface[]> {
        const query    = new URLSearchParams({'fields[apps]': 'name,bundleId,sku', 'limit': '200'});
        const response = await this.requestJSON<{data: AppStoreConnectAPIAppInterface[]}>(`${BASE_URL}/apps?${query.toString()}`, {headers: this.headers()});

        return response.data.map((app) => ({bundleId: app.attributes.bundleId, id: app.id, name: app.attributes.name, sku: app.attributes.sku}));
    }

    /** Daily Summary Sales Report of one day (ISO date, Pacific Time). */
    async getSalesReport(vendorNumber: string, date: string, version: string): Promise<AppStoreConnectAPISalesReportInterface> {
        // URLSearchParams encodes the brackets, unencoded brackets end in 400 Bad Request
        const query = new URLSearchParams({
            'filter[frequency]':     'DAILY',
            'filter[reportDate]':    date,
            'filter[reportSubType]': 'SUMMARY',
            'filter[reportType]':    'SALES',
            'filter[vendorNumber]':  vendorNumber,
            'filter[version]':       version,
        });

        const response = await this.request(`${BASE_URL}/salesReports?${query.toString()}`, {headers: {...this.headers(), accept: 'application/a-gzip'}}, [404]);

        if (response.status === 404) {
            const body = await response.text();

            return {status: /not available yet/i.test(body) ? AppStoreReportStatusEnum.PENDING : AppStoreReportStatusEnum.EMPTY, tsv: ''};
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        // gzip magic number, fetch may already have decompressed the body
        const tsv    = buffer[0] === 0x1f && buffer[1] === 0x8b ? gunzipSync(buffer).toString('utf8') : buffer.toString('utf8');

        return {status: AppStoreReportStatusEnum.AVAILABLE, tsv};
    }

    protected headers(): Record<string, string> {
        return {authorization: `Bearer ${this.auth.getToken()}`};
    }
}
