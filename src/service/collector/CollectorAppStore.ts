import AggregateEnum from '@/enum/AggregateEnum';
import AppStoreReportStatusEnum from '@/enum/AppStoreReportStatusEnum';
import type AppStoreAppModelInterface from '@/model/appstore/AppStoreAppModelInterface';
import type AppStoreDayCountsInterface from '@/model/appstore/AppStoreDayCountsInterface';
import type ITunesLookupResultInterface from '@/model/appstore/ITunesLookupResultInterface';
import type DeviceInterface from '@/model/DeviceInterface';
import type EntityInterface from '@/model/EntityInterface';
import Collector from '@/service/collector/Collector';
import DayRange from '@/service/date/DayRange';
import type AppStoreConnectAPIClient from '@/service/http/AppStoreConnectAPIClient';
import type ITunesLookupAPIClient from '@/service/http/ITunesLookupAPIClient';
import type JSONFileStore from '@/service/JSONFileStore';
import type Logger from '@/service/Logger';
import AppStoreSalesReportParser from '@/service/parser/AppStoreSalesReportParser';
import Series from '@/service/series/Series';

interface CollectorAppStoreConstructorOptionInterface {
    /** Apple IDs of the apps to show, empty for every app of the account. */
    apps: string[];
    client: AppStoreConnectAPIClient;
    days: number;
    interval: number;
    logger: Logger;
    lookupClient: ITunesLookupAPIClient;
    ratingCountry: string;
    reportVersion: string;
    store: JSONFileStore;
    vendorNumber: string;
}

interface StoredReportInterface {
    apps: Record<string, AppStoreDayCountsInterface>;
    status: AppStoreReportStatusEnum;
}

const STORE_KEY = 'appStore.reports';
// a first start loads the whole period, later runs only the missing days
const MAX_REPORTS_PER_RUN = 45;

/**
 * Apple only offers one Summary Sales Report per day, so the daily units are cached in the store and only the days
 * that are missing get requested.
 */
export default class CollectorAppStore extends Collector {
    protected readonly apps: string[];
    protected readonly client: AppStoreConnectAPIClient;
    protected readonly days: number;
    protected readonly logger: Logger;
    protected readonly lookupClient: ITunesLookupAPIClient;
    protected readonly ratingCountry: string;
    protected readonly reportVersion: string;
    protected readonly store: JSONFileStore;
    protected readonly vendorNumber: string;

    constructor({apps, client, days, interval, logger, lookupClient, ratingCountry, reportVersion, store, vendorNumber}: CollectorAppStoreConstructorOptionInterface) {
        super('app_store', 'App Store', interval);

        this.apps          = apps;
        this.client        = client;
        this.days          = days;
        this.logger        = logger;
        this.lookupClient  = lookupClient;
        this.ratingCountry = ratingCountry;
        this.reportVersion = reportVersion;
        this.store         = store;
        this.vendorNumber  = vendorNumber;
    }

    async collect(): Promise<EntityInterface[]> {
        const apps    = (await this.client.getApps()).filter((app) => this.apps.length === 0 || this.apps.includes(app.id));
        const reports = await this.loadReports();
        const end     = Series.latestDate(Object.keys(reports)) ?? DayRange.shift(DayRange.today(), -2);
        const dates   = DayRange.days(end, this.days);

        let lookup = new Map<string, ITunesLookupResultInterface>();
        try {
            lookup = await this.lookupClient.lookup(apps.map((app) => app.id), this.ratingCountry);
        }
        catch (error) {
            this.logger.warn('Could not read the ratings from the iTunes lookup', error);
        }

        return apps.flatMap((app) => this.createEntities(app, reports, dates, lookup.get(app.id)));
    }

    protected createEntities(app: AppStoreAppModelInterface, reports: Record<string, StoredReportInterface>, dates: string[], lookup: ITunesLookupResultInterface | undefined): EntityInterface[] {
        const device: DeviceInterface = {id: `app_store_${app.id}`, model: 'App Store', name: `${app.name} (App Store)`, url: lookup?.trackViewUrl ?? `https://apps.apple.com/app/id${app.id}`};
        const prefix                  = `app_store_${app.id}`;
        const downloads               = new Map<string, number>();
        const redownloads             = new Map<string, number>();
        const updates                 = new Map<string, number>();

        for (const date of dates) {
            const counts = reports[date]?.apps[app.id];
            if (counts === undefined) {
                continue;
            }
            downloads.set(date, counts.downloads);
            redownloads.set(date, counts.redownloads);
            updates.set(date, counts.updates);
        }

        const seriesDownloads = Series.fromMap(downloads, dates);

        return [
            {
                aggregate:  AggregateEnum.APP_DOWNLOADS,
                attributes: {bundle_id: app.bundleId, last_date: dates.at(-1) ?? null},
                device,
                icon:       'mdi:apple',
                id:         `${prefix}_downloads`,
                name:       `Downloads ${this.days} days`,
                series:     seriesDownloads,
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.sum(seriesDownloads),
            },
            {
                attributes: {date: Series.last(seriesDownloads)?.date ?? null},
                device,
                icon:       'mdi:apple',
                id:         `${prefix}_downloads_day`,
                name:       'Downloads last day',
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.last(seriesDownloads)?.value ?? null,
            },
            {
                device,
                icon:       'mdi:cloud-download',
                id:         `${prefix}_redownloads`,
                name:       `Redownloads ${this.days} days`,
                series:     Series.fromMap(redownloads, dates),
                stateClass: 'measurement',
                unit:       'downloads',
                value:      Series.sum(Series.fromMap(redownloads, dates)),
            },
            {
                device,
                icon:       'mdi:update',
                id:         `${prefix}_updates`,
                name:       `Updates ${this.days} days`,
                stateClass: 'measurement',
                unit:       'updates',
                value:      Series.sum(Series.fromMap(updates, dates)),
            },
            {
                attributes: {country: this.ratingCountry, rating_count: lookup?.userRatingCount ?? null},
                device,
                icon:       'mdi:star',
                id:         `${prefix}_rating`,
                name:       'Rating',
                precision:  1,
                stateClass: 'measurement',
                // Apple returns 0 for apps without ratings
                value:      (lookup?.userRatingCount ?? 0) === 0 ? null : lookup?.averageUserRating ?? null,
            },
            {
                attributes: {released_at: lookup?.currentVersionReleaseDate ?? null},
                device,
                icon:       'mdi:tag',
                id:         `${prefix}_version`,
                name:       'Version',
                value:      lookup?.version ?? null,
            },
        ];
    }

    /** Loads the missing reports of the period, newest first, and drops reports outside of it. */
    protected async loadReports(): Promise<Record<string, StoredReportInterface>> {
        const reports = {...this.store.get<Record<string, StoredReportInterface>>(STORE_KEY, {})};
        const latest  = DayRange.shift(DayRange.today(), -1);
        const wanted  = DayRange.days(latest, this.days + 3).reverse();
        let requests  = 0;

        try {
            for (const date of wanted) {
                if (reports[date] !== undefined) {
                    continue;
                }
                if (requests >= MAX_REPORTS_PER_RUN) {
                    break;
                }
                requests++;

                const report = await this.client.getSalesReport(this.vendorNumber, date, this.reportVersion);
                if (report.status === AppStoreReportStatusEnum.PENDING) {
                    this.logger.debug(`Report of ${date} is not available yet`);
                    continue;
                }

                reports[date] = {
                    apps:   Object.fromEntries(AppStoreSalesReportParser.parse(report.tsv)),
                    status: report.status,
                };
            }
        }
        finally {
            // reports loaded before an error are kept
            const oldest = wanted.at(-1) ?? latest;
            for (const date of Object.keys(reports)) {
                if (date < oldest) {
                    delete reports[date];
                }
            }

            this.store.set(STORE_KEY, reports);
        }

        return reports;
    }
}
