import AggregateEnum from '@/enum/AggregateEnum';
import type EntityInterface from '@/model/EntityInterface';
import Collector from '@/service/collector/Collector';
import DayRange from '@/service/date/DayRange';
import type BingAPIClient from '@/service/http/BingAPIClient';
import type Logger from '@/service/Logger';
import Series from '@/service/series/Series';
import SiteNameNormalizer from '@/service/SiteNameNormalizer';
import Slug from '@/service/Slug';
import WebsiteDeviceFactory from '@/service/WebsiteDeviceFactory';

interface CollectorBingConstructorOptionInterface {
    client: BingAPIClient;
    days: number;
    interval: number;
    logger: Logger;
    /** Site URLs as in Bing Webmaster Tools, empty for every verified site of the account. */
    sites: string[];
    topQueries: number;
}

export default class CollectorBing extends Collector {
    protected readonly client: BingAPIClient;
    protected readonly days: number;
    protected readonly logger: Logger;
    protected readonly sites: string[];
    protected readonly topQueries: number;

    constructor({client, days, interval, logger, sites, topQueries}: CollectorBingConstructorOptionInterface) {
        super('bing', 'Bing Webmaster Tools', interval);

        this.client     = client;
        this.days       = days;
        this.logger     = logger;
        this.sites      = sites;
        this.topQueries = topQueries;
    }

    async collect(): Promise<EntityInterface[]> {
        const sites = this.sites.length > 0 ? this.sites : await this.client.getUserSites();
        if (sites.length === 0) {
            this.logger.warn('No verified site in Bing Webmaster Tools');
        }

        const entities: EntityInterface[] = [];
        for (const site of sites) {
            entities.push(...await this.collectSite(site));
        }

        return entities;
    }

    protected async collectSite(site: string): Promise<EntityInterface[]> {
        const host    = SiteNameNormalizer.host(site);
        const slug    = Slug.create(host);
        const device  = WebsiteDeviceFactory.create(host);
        const traffic = await this.client.getRankAndTrafficStats(site);

        // several entries for one day are possible, they are added up
        const clicksByDate      = new Map<string, number>();
        const impressionsByDate = new Map<string, number>();
        for (const entry of traffic) {
            clicksByDate.set(entry.date, (clicksByDate.get(entry.date) ?? 0) + entry.clicks);
            impressionsByDate.set(entry.date, (impressionsByDate.get(entry.date) ?? 0) + entry.impressions);
        }

        const end         = Series.latestDate(clicksByDate.keys()) ?? DayRange.shift(DayRange.today(), -2);
        const dates       = DayRange.days(end, this.days);
        const clicks      = Series.fromMap(clicksByDate, dates);
        const impressions = Series.fromMap(impressionsByDate, dates);
        const sumClicks   = Series.sum(clicks);
        const sumImpr     = Series.sum(impressions);

        let topQueries: Record<string, unknown>[] = [];
        try {
            const queries = await this.client.getQueryStats(site);
            const latest  = Series.latestDate(queries.map((query) => query.date));

            topQueries = queries.filter((query) => query.date === latest)
                                .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
                                .slice(0, this.topQueries)
                                .map((query) => ({clicks: query.clicks, impressions: query.impressions, position: query.avgImpressionPosition, query: query.query, week: query.date}));
        }
        catch (error) {
            this.logger.warn(`Could not read the query stats of ${site}`, error);
        }

        return [
            {
                aggregate:  AggregateEnum.WEBSITE_CLICKS,
                attributes: {last_date: end, site, top_queries: topQueries},
                device,
                icon:       'mdi:microsoft-bing',
                id:         `website_${slug}_bing_clicks`,
                name:       `Bing clicks ${this.days} days`,
                series:     clicks,
                stateClass: 'measurement',
                unit:       'clicks',
                value:      sumClicks,
            },
            {
                aggregate:  AggregateEnum.WEBSITE_IMPRESSIONS,
                attributes: {last_date: end},
                device,
                icon:       'mdi:microsoft-bing',
                id:         `website_${slug}_bing_impressions`,
                name:       `Bing impressions ${this.days} days`,
                series:     impressions,
                stateClass: 'measurement',
                unit:       'impressions',
                value:      sumImpr,
            },
            {
                device,
                icon:       'mdi:percent',
                id:         `website_${slug}_bing_ctr`,
                name:       `Bing CTR ${this.days} days`,
                precision:  1,
                stateClass: 'measurement',
                unit:       '%',
                value:      sumImpr === 0 ? null : Math.round(sumClicks / sumImpr * 1000) / 10,
            },
        ];
    }
}
