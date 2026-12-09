import SourceStatusEnum from '@/enum/SourceStatusEnum';
import type DeviceInterface from '@/model/DeviceInterface';
import type SourceStatusInterface from '@/model/SourceStatusInterface';
import type Collector from '@/service/collector/Collector';
import type HomeAssistantPublisher from '@/service/homeassistant/HomeAssistantPublisher';
import Logger from '@/service/Logger';

interface CollectorSchedulerConstructorOptionInterface {
    collectors: Collector[];
    logger: Logger;
    publisher: HomeAssistantPublisher;
}

const STATUS_DEVICE: DeviceInterface = {id: 'collector', model: 'dev-stats-collector', name: 'Dev Stats Collector'};
// an unchanged status is re-published at most every 5 minutes, fast collectors would flood Home Assistant otherwise
const STATUS_REFRESH_MS = 5 * 60 * 1000;

/** Runs every collector in its own interval, never two runs of the same collector at once. */
export default class CollectorScheduler {
    protected readonly collectors: Collector[];
    protected readonly logger: Logger;
    protected readonly publisher: HomeAssistantPublisher;
    protected running: boolean                                      = false;
    protected readonly statusPublished: Map<string, number>         = new Map();
    protected readonly statuses: Map<string, SourceStatusInterface> = new Map();
    protected readonly timers: Map<string, NodeJS.Timeout>          = new Map();

    get status(): Record<string, SourceStatusInterface> {
        return Object.fromEntries(this.statuses);
    }

    constructor({collectors, logger, publisher}: CollectorSchedulerConstructorOptionInterface) {
        this.collectors = collectors;
        this.logger     = logger;
        this.publisher  = publisher;
    }

    protected async publishStatus(collector: Collector, status: SourceStatusInterface): Promise<void> {
        await this.publisher.publish(`status_${collector.id}`, [{
            attributes: {
                duration_ms:  status.durationMs,
                entities:     status.entities,
                last_attempt: status.lastAttempt,
                last_error:   status.lastError,
                last_success: status.lastSuccess,
            },
            device:     STATUS_DEVICE,
            icon:       status.status === SourceStatusEnum.ERROR ? 'mdi:alert-circle' : 'mdi:check-circle',
            id:         `${collector.id}_status`,
            name:       `${collector.name} status`,
            value:      status.status,
        }]);
    }

    protected async run(collector: Collector): Promise<void> {
        const logger   = this.logger.child(collector.id);
        const previous = this.statuses.get(collector.id);
        const started  = Date.now();
        const status: SourceStatusInterface = {
            durationMs:  null,
            entities:    previous?.entities ?? 0,
            lastAttempt: new Date(started).toISOString(),
            lastError:   previous?.lastError ?? null,
            lastSuccess: previous?.lastSuccess ?? null,
            status:      previous?.status ?? SourceStatusEnum.PENDING,
        };

        try {
            const entities = await collector.collect();
            await this.publisher.publish(collector.id, entities);

            status.entities    = entities.length;
            status.lastError   = null;
            status.lastSuccess = new Date().toISOString();
            status.status      = SourceStatusEnum.OK;
            logger.debug(`Published ${entities.length} entities in ${Date.now() - started}ms`);
        }
        catch (error) {
            // the entities of the last successful run stay in Home Assistant
            status.lastError = Logger.errorMessage(error);
            status.status    = SourceStatusEnum.ERROR;
            logger.error('Collecting failed', error);
        }

        status.durationMs = Date.now() - started;
        this.statuses.set(collector.id, status);

        const changed = previous?.status !== status.status || previous.lastError !== status.lastError;
        if (changed || Date.now() - (this.statusPublished.get(collector.id) ?? 0) >= STATUS_REFRESH_MS) {
            try {
                await this.publishStatus(collector, status);
                this.statusPublished.set(collector.id, Date.now());
            }
            catch (error) {
                logger.warn('Could not publish the status', error);
            }
        }

        if (this.running) {
            this.timers.set(collector.id, setTimeout(() => void this.run(collector), collector.nextInterval()));
        }
    }

    start(): this {
        this.running = true;

        for (const collector of this.collectors) {
            this.statuses.set(collector.id, {durationMs: null, entities: 0, lastAttempt: null, lastError: null, lastSuccess: null, status: SourceStatusEnum.PENDING});
            this.logger.info(`Starting ${collector.name} every ${Math.round(collector.interval / 1000)}s`);
            void this.run(collector);
        }

        return this;
    }

    stop(): this {
        this.running = false;

        for (const timer of this.timers.values()) {
            clearTimeout(timer);
        }
        this.timers.clear();

        return this;
    }
}
