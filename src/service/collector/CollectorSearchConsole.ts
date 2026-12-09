import AggregateEnum from '@/enum/AggregateEnum';
import type EntityInterface from '@/model/EntityInterface';
import Collector from '@/service/collector/Collector';
import DayRange from '@/service/date/DayRange';
import type SearchConsoleAPIClient from '@/service/http/SearchConsoleAPIClient';
import type Logger from '@/service/Logger';
import Series from '@/service/series/Series';
import SiteNameNormalizer from '@/service/SiteNameNormalizer';
import Slug from '@/service/Slug';
import WebsiteDeviceFactory from '@/service/WebsiteDeviceFactory';

interface CollectorSearchConsoleConstructorOptionInterface {
    client: SearchConsoleAPIClient;
    days: number;
    interval: number;
    logger: Logger;
    /** Properties as in Search Console ("sc-domain:example.com"), empty for every property of the service account. */
    sites: string[];
    topQueries: number;
}

export default class CollectorSearchConsole extends Collector {
    protected readonly client: SearchConsoleAPIClient;
    protected readonly days: number;
    protected readonly logger: Logger;
    protected readonly sites: string[];
    protected readonly topQueries: number;

    constructor({client, days, interval, logger, sites, topQueries}: CollectorSearchConsoleConstructorOptionInterface) {
        super('search_console', 'Google Search Console', interval);

        this.client     = client;
        this.days       = days;
        this.logger     = logger;
        this.sites      = sites;
        this.topQueries = topQueries;
    }

    async collect(): Promise<EntityInterface[]> {
        const sites = this.sites.length > 0 ? this.sites : await this.client.getSites();
        if (sites.length === 0) {
            this.logger.warn('The service account has no Search Console property, add it as user to every property');
        }

        const entities: EntityInterface[] = [];
        for (const site of sites) {
            entities.push(...await this.collectSite(site));
        }

        return entities;
    }

    protected async collectSite(site: string): Promise<EntityInterface[]> {
        const host   = SiteNameNormalizer.host(site);
        const slug   = Slug.create(host);
        const device = WebsiteDeviceFactory.create(host);
        const today  = DayRange.today();

        // "all" includes the fresh data of the last days that is not final yet
        const rows = await this.client.query(site, {
            dataState:  'all',
            dimensions: ['date'],
            endDate:    today,
            rowLimit:   1000,
            startDate:  DayRange.shift(today, -(this.days + 7)),
        });

        const end         = Series.latestDate(rows.map((row) => row.keys[0] ?? '')) ?? DayRange.shift(today, -3);
        const dates       = DayRange.days(end, this.days);
        const inRange     = rows.filter((row) => dates.includes(row.keys[0] ?? ''));
        const clicks      = Series.fromMap(new Map(inRange.map((row) => [row.keys[0] ?? '', row.clicks])), dates);
        const impressions = Series.fromMap(new Map(inRange.map((row) => [row.keys[0] ?? '', row.impressions])), dates);
        const sumClicks   = Series.sum(clicks);
        const sumImpr     = Series.sum(impressions);
        // the position of a day is weighted with its impressions to get the position of the period
        const weighted    = inRange.reduce((total, row) => total + row.position * row.impressions, 0);

        const queries = await this.client.query(site, {
            dataState:  'all',
            dimensions: ['query'],
            endDate:    end,
            rowLimit:   this.topQueries,
            startDate:  dates[0] ?? end,
        });

        return [
            {
                aggregate:  AggregateEnum.WEBSITE_CLICKS,
                attributes: {
                    last_date:   end,
                    site,
                    top_queries: queries.map((row) => ({clicks: row.clicks, impressions: row.impressions, position: Math.round(row.position * 10) / 10, query: row.keys[0] ?? ''})),
                },
                device,
                icon:       'mdi:google',
                id:         `website_${slug}_google_clicks`,
                name:       `Google clicks ${this.days} days`,
                series:     clicks,
                stateClass: 'measurement',
                unit:       'clicks',
                value:      sumClicks,
            },
            {
                aggregate:  AggregateEnum.WEBSITE_IMPRESSIONS,
                attributes: {last_date: end},
                device,
                icon:       'mdi:google',
                id:         `website_${slug}_google_impressions`,
                name:       `Google impressions ${this.days} days`,
                series:     impressions,
                stateClass: 'measurement',
                unit:       'impressions',
                value:      sumImpr,
            },
            {
                device,
                icon:       'mdi:percent',
                id:         `website_${slug}_google_ctr`,
                name:       `Google CTR ${this.days} days`,
                precision:  1,
                stateClass: 'measurement',
                unit:       '%',
                value:      sumImpr === 0 ? null : Math.round(sumClicks / sumImpr * 1000) / 10,
            },
            {
                device,
                icon:       'mdi:format-list-numbered',
                id:         `website_${slug}_google_position`,
                name:       `Google position ${this.days} days`,
                precision:  1,
                stateClass: 'measurement',
                value:      sumImpr === 0 ? null : Math.round(weighted / sumImpr * 10) / 10,
            },
        ];
    }
}
