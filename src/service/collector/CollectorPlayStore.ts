import AggregateEnum from '@/enum/AggregateEnum';
import type DeviceInterface from '@/model/DeviceInterface';
import type EntityInterface from '@/model/EntityInterface';
import Collector from '@/service/collector/Collector';
import DayRange from '@/service/date/DayRange';
import type GoogleCloudStorageAPIClient from '@/service/http/GoogleCloudStorageAPIClient';
import type Logger from '@/service/Logger';
import CSVParser from '@/service/parser/CSVParser';
import Series from '@/service/series/Series';
import Slug from '@/service/Slug';

interface CollectorPlayStoreConstructorOptionInterface {
    /** Display name per package name, the package name is used without an entry. */
    appNames: Map<string, string>;
    /** Package names to show, empty for every app with reports in the bucket. */
    apps: string[];
    bucket: string;
    client: GoogleCloudStorageAPIClient;
    days: number;
    interval: number;
    logger: Logger;
}

interface ReportFileInterface {
    month: string;
    name: string;
    packageName: string;
}

interface CachedReportInterface {
    generation: string;
    rows: Record<string, string>[];
}

const INSTALLS_PATTERN = /^stats\/installs\/installs_(.+)_(\d{6})_overview\.csv$/;
const RATINGS_PATTERN  = /^stats\/ratings\/ratings_(.+)_(\d{6})_overview\.csv$/;

/**
 * Google Play writes its statistics as monthly CSV files (UTF-16) into a Cloud Storage bucket of the developer account
 * and updates them daily. Files are only downloaded again when their generation changed.
 */
export default class CollectorPlayStore extends Collector {
    protected readonly appNames: Map<string, string>;
    protected readonly apps: string[];
    protected readonly bucket: string;
    protected readonly cache: Map<string, CachedReportInterface> = new Map();
    protected readonly client: GoogleCloudStorageAPIClient;
    protected readonly days: number;
    protected readonly logger: Logger;

    constructor({appNames, apps, bucket, client, days, interval, logger}: CollectorPlayStoreConstructorOptionInterface) {
        super('play_store', 'Google Play', interval);

        this.appNames = appNames;
        this.apps     = apps;
        this.bucket   = bucket;
        this.client   = client;
        this.days     = days;
        this.logger   = logger;
    }

    async collect(): Promise<EntityInterface[]> {
        const installs = await this.listReports('stats/installs/installs_', INSTALLS_PATTERN);
        const ratings  = await this.listReports('stats/ratings/ratings_', RATINGS_PATTERN);
        const packages = [...new Set(installs.map((file) => file.packageName))].filter((name) => this.apps.length === 0 || this.apps.includes(name))
                                                                               .sort();
        if (packages.length === 0) {
            this.logger.warn(`No install reports in bucket ${this.bucket}, is the service account invited in the Play Console?`);
        }

        const entities: EntityInterface[] = [];
        for (const packageName of packages) {
            entities.push(...await this.collectApp(packageName, installs, ratings));
        }

        return entities;
    }

    protected async collectApp(packageName: string, installFiles: ReportFileInterface[], ratingFiles: ReportFileInterface[]): Promise<EntityInterface[]> {
        // 31 days span at most two months, one more for the days the newest file is behind
        const months     = Math.ceil(this.days / 28) + 1;
        const rows       = await this.loadRows(installFiles.filter((file) => file.packageName === packageName), months);
        const installs   = new Map<string, number>();
        const uninstalls = new Map<string, number>();
        let active: number | null = null;
        let activeDate            = '';

        for (const row of rows) {
            const date = row['Date'] ?? '';
            installs.set(date, CollectorPlayStore.number(row['Daily Device Installs'] ?? row['Install events']) ?? 0);
            uninstalls.set(date, CollectorPlayStore.number(row['Daily Device Uninstalls'] ?? row['Uninstall events']) ?? 0);

            const activeInstalls = CollectorPlayStore.number(row['Active Device Installs']);
            if (activeInstalls !== null && date >= activeDate) {
                active     = activeInstalls;
                activeDate = date;
            }
        }

        const ratingRows = await this.loadRows(ratingFiles.filter((file) => file.packageName === packageName), 1);
        const rating     = CollectorPlayStore.number(ratingRows.filter((row) => CollectorPlayStore.number(row['Total Average Rating']) !== null).at(-1)?.['Total Average Rating']);

        const end                     = Series.latestDate(installs.keys()) ?? DayRange.shift(DayRange.today(), -2);
        const dates                   = DayRange.days(end, this.days);
        const series                  = Series.fromMap(installs, dates);
        const slug                    = Slug.create(packageName);
        const device: DeviceInterface = {
            id:    `play_store_${slug}`,
            model: 'Google Play',
            name:  `${this.appNames.get(packageName) ?? packageName} (Google Play)`,
            url:   `https://play.google.com/store/apps/details?id=${packageName}`,
        };

        return [
            {
                aggregate:  AggregateEnum.APP_DOWNLOADS,
                attributes: {last_date: end, package_name: packageName},
                device,
                icon:       'mdi:google-play',
                id:         `play_store_${slug}_installs`,
                name:       `Installs ${this.days} days`,
                series,
                stateClass: 'measurement',
                unit:       'installs',
                value:      Series.sum(series),
            },
            {
                attributes: {date: Series.last(series)?.date ?? null},
                device,
                icon:       'mdi:google-play',
                id:         `play_store_${slug}_installs_day`,
                name:       'Installs last day',
                stateClass: 'measurement',
                unit:       'installs',
                value:      Series.last(series)?.value ?? null,
            },
            {
                device,
                icon:       'mdi:delete-outline',
                id:         `play_store_${slug}_uninstalls`,
                name:       `Uninstalls ${this.days} days`,
                stateClass: 'measurement',
                unit:       'uninstalls',
                value:      Series.sum(Series.fromMap(uninstalls, dates)),
            },
            {
                attributes: {date: activeDate === '' ? null : activeDate},
                device,
                icon:       'mdi:cellphone-check',
                id:         `play_store_${slug}_active_installs`,
                name:       'Active installs',
                stateClass: 'measurement',
                unit:       'devices',
                value:      active,
            },
            {
                device,
                icon:       'mdi:star',
                id:         `play_store_${slug}_rating`,
                name:       'Rating',
                precision:  1,
                stateClass: 'measurement',
                value:      rating,
            },
        ];
    }

    protected async listReports(prefix: string, pattern: RegExp): Promise<ReportFileInterface[]> {
        const objects = await this.client.listObjects(this.bucket, prefix);
        const result: ReportFileInterface[] = [];

        for (const object of objects) {
            const match = pattern.exec(object.name);
            if (match === null) {
                continue;
            }

            result.push({month: match[2] ?? '', name: object.name, packageName: match[1] ?? ''});
            // drop the cache of a changed file
            const cached = this.cache.get(object.name);
            if (cached !== undefined && cached.generation !== object.generation) {
                this.cache.delete(object.name);
            }
            if (this.cache.has(object.name) === false) {
                this.cache.set(object.name, {generation: object.generation, rows: []});
            }
        }

        return result;
    }

    /** Rows of the newest `months` files, sorted by date. */
    protected async loadRows(files: ReportFileInterface[], months: number): Promise<Record<string, string>[]> {
        const newest = [...files].sort((a, b) => b.month.localeCompare(a.month))
                                 .slice(0, months);
        const rows: Record<string, string>[] = [];

        for (const file of newest) {
            const cached = this.cache.get(file.name);
            if (cached !== undefined && cached.rows.length > 0) {
                rows.push(...cached.rows);
                continue;
            }

            const parsed = CSVParser.parse(CSVParser.decode(await this.client.download(this.bucket, file.name)));
            this.cache.set(file.name, {generation: cached?.generation ?? '', rows: parsed});
            rows.push(...parsed);
        }

        return rows.sort((a, b) => (a['Date'] ?? '').localeCompare(b['Date'] ?? ''));
    }

    static number(value: string | undefined): number | null {
        if (value === undefined || value === '' || value === 'NA') {
            return null;
        }
        const parsed = Number(value);

        return Number.isFinite(parsed) ? parsed : null;
    }
}
