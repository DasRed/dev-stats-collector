import mqtt, {type MqttClient} from 'mqtt';
import AggregateEnum from '@/enum/AggregateEnum';
import type DeviceInterface from '@/model/DeviceInterface';
import type EntityInterface from '@/model/EntityInterface';
import type SeriesPointInterface from '@/model/SeriesPointInterface';
import type JSONFileStore from '@/service/JSONFileStore';
import type Logger from '@/service/Logger';
import Series from '@/service/series/Series';

interface HomeAssistantPublisherConstructorOptionInterface {
    baseTopic: string;
    days: number;
    discoveryPrefix: string;
    logger: Logger;
    statusTopic: string;
    store: JSONFileStore;
    version: string;
}

interface HomeAssistantPublisherConnectOptionInterface {
    clientId: string;
    password: string;
    url: string;
    username: string;
}

interface AggregateDefinitionInterface {
    icon: string;
    name: string;
    unit: string;
}

const AGGREGATES: Record<AggregateEnum, AggregateDefinitionInterface> = {
    [AggregateEnum.APP_DOWNLOADS]:       {icon: 'mdi:cellphone-arrow-down', name: 'App downloads', unit: 'downloads'},
    [AggregateEnum.NPM_DOWNLOADS]:       {icon: 'mdi:npm', name: 'npm downloads', unit: 'downloads'},
    [AggregateEnum.WEBSITE_CLICKS]:      {icon: 'mdi:cursor-default-click', name: 'Search clicks', unit: 'clicks'},
    [AggregateEnum.WEBSITE_IMPRESSIONS]: {icon: 'mdi:eye', name: 'Search impressions', unit: 'impressions'},
};

const TOTAL_DEVICE: DeviceInterface = {id: 'total', model: 'Totals', name: 'Dev Stats'};

const STORE_KEY = 'homeAssistant.entities';

/**
 * Publishes entities via MQTT discovery. Configs and states are retained, so Home Assistant gets them back after a
 * restart; they are additionally re-sent when Home Assistant announces itself as online.
 */
export default class HomeAssistantPublisher {
    protected readonly aggregates: Map<AggregateEnum, Map<string, SeriesPointInterface[]>> = new Map();
    protected readonly baseTopic: string;
    protected client: MqttClient | null = null;
    protected readonly days: number;
    protected readonly discoveryPrefix: string;
    protected readonly logger: Logger;
    protected readonly published: Map<string, string> = new Map();
    protected readonly statusTopic: string;
    protected readonly store: JSONFileStore;
    protected readonly version: string;

    get availabilityTopic(): string {
        return `${this.baseTopic}/bridge/state`;
    }

    get connected(): boolean {
        return this.client?.connected ?? false;
    }

    constructor({baseTopic, days, discoveryPrefix, logger, statusTopic, store, version}: HomeAssistantPublisherConstructorOptionInterface) {
        this.baseTopic       = baseTopic;
        this.days            = days;
        this.discoveryPrefix = discoveryPrefix;
        this.logger          = logger;
        this.statusTopic     = statusTopic;
        this.store           = store;
        this.version         = version;
    }

    /** Connects in the background and keeps reconnecting, everything published meanwhile is sent once connected. */
    connect({clientId, password, url, username}: HomeAssistantPublisherConnectOptionInterface): this {
        this.client = mqtt.connect(url, {
            clientId,
            password:        password === '' ? undefined : password,
            reconnectPeriod: 5000,
            username:        username === '' ? undefined : username,
            will:            {payload: Buffer.from('offline'), qos: 1, retain: true, topic: this.availabilityTopic},
        });

        this.client.on('connect', () => void this.handleConnect());
        this.client.on('message', (topic, payload) => void this.handleMessage(topic, payload.toString()));
        this.client.on('error', (error) => this.logger.warn('MQTT error', error));
        this.client.on('offline', () => this.logger.warn('MQTT is offline, reconnecting'));

        return this;
    }

    protected createDiscoveryConfig(entity: EntityInterface): Record<string, unknown> {
        const stateTopic = `${this.baseTopic}/state/${entity.id}`;
        const config: Record<string, unknown> = {
            availability_topic:       this.availabilityTopic,
            default_entity_id:        `sensor.dev_stats_${entity.id}`,
            device:                   {
                identifiers:  [`dev_stats_${entity.device.id}`],
                manufacturer: 'DasRed',
                model:        entity.device.model,
                name:         entity.device.name,
                sw_version:   this.version,
                ...(entity.device.url === undefined ? {} : {configuration_url: entity.device.url}),
            },
            json_attributes_template: '{{ value_json.attributes | tojson }}',
            json_attributes_topic:    stateTopic,
            name:                     entity.name,
            origin:                   {
                name:        'dev-stats-collector',
                support_url: 'https://github.com/DasRed/dev-stats-collector',
                sw_version:  this.version,
            },
            state_topic:              stateTopic,
            unique_id:                `dev_stats_${entity.id}`,
            value_template:           '{{ value_json.state }}',
        };

        if (entity.deviceClass !== undefined) {
            config.device_class = entity.deviceClass;
        }
        if (entity.icon !== undefined) {
            config.icon = entity.icon;
        }
        if (entity.precision !== undefined) {
            config.suggested_display_precision = entity.precision;
        }
        if (entity.stateClass !== undefined) {
            config.state_class = entity.stateClass;
        }
        if (entity.unit !== undefined) {
            config.unit_of_measurement = entity.unit;
        }

        return config;
    }

    async disconnect(): Promise<void> {
        if (this.client === null) {
            return;
        }

        try {
            await this.client.publishAsync(this.availabilityTopic, 'offline', {qos: 1, retain: true});
            await this.client.endAsync();
        }
        catch (error) {
            this.logger.warn('Could not disconnect from MQTT cleanly', error);
        }
        this.client = null;
    }

    protected async handleConnect(): Promise<void> {
        if (this.client === null) {
            return;
        }

        this.logger.info('MQTT connected');

        try {
            await this.client.publishAsync(this.availabilityTopic, 'online', {qos: 1, retain: true});
            await this.client.subscribeAsync(this.statusTopic);
            // first connect or reconnect: everything published while offline is sent now
            await this.republish();
        }
        catch (error) {
            this.logger.warn('Could not announce availability', error);
        }
    }

    protected async handleMessage(topic: string, payload: string): Promise<void> {
        if (topic !== this.statusTopic || payload !== 'online') {
            return;
        }

        this.logger.info('Home Assistant is online, re-sending discovery and states');

        try {
            await this.republish();
        }
        catch (error) {
            this.logger.warn('Could not re-send discovery and states', error);
        }
    }

    /** Publishes every entity of a source and removes the entities of that source that are gone since the last call. */
    async publish(source: string, entities: EntityInterface[]): Promise<void> {
        const touched = new Set<AggregateEnum>();

        for (const entity of entities) {
            await this.publishEntity(entity);

            if (entity.aggregate !== undefined && entity.series !== undefined) {
                const members = this.aggregates.get(entity.aggregate) ?? new Map<string, SeriesPointInterface[]>();
                members.set(entity.id, entity.series);
                this.aggregates.set(entity.aggregate, members);
                touched.add(entity.aggregate);
            }
        }

        for (const aggregate of await this.removeStale(source, entities.map((entity) => entity.id))) {
            touched.add(aggregate);
        }

        await this.publishAggregates(touched);
    }

    protected async publishAggregates(aggregates: Set<AggregateEnum>): Promise<void> {
        for (const aggregate of aggregates) {
            const members    = this.aggregates.get(aggregate) ?? new Map<string, SeriesPointInterface[]>();
            const definition = AGGREGATES[aggregate];
            const series     = Series.merge([...members.values()]).slice(-this.days);

            await this.publishEntity({
                attributes: {members: [...members.keys()]},
                device:     TOTAL_DEVICE,
                icon:       definition.icon,
                id:         `total_${aggregate}`,
                name:       definition.name,
                series,
                stateClass: 'measurement',
                unit:       definition.unit,
                value:      members.size === 0 ? null : Series.sum(series),
            });
        }
    }

    protected async publishEntity(entity: EntityInterface): Promise<void> {
        const attributes: Record<string, unknown> = {...entity.attributes};
        if (entity.series !== undefined) {
            attributes.series = entity.series;
        }

        await this.publishRetained(`${this.discoveryPrefix}/sensor/dev_stats/${entity.id}/config`, JSON.stringify(this.createDiscoveryConfig(entity)));
        await this.publishRetained(`${this.baseTopic}/state/${entity.id}`, JSON.stringify({attributes, state: entity.value}));
    }

    /** Unchanged payloads are not sent again, the retained message is still on the broker. */
    protected async publishRetained(topic: string, payload: string): Promise<void> {
        if (this.published.get(topic) === payload) {
            return;
        }

        this.published.set(topic, payload);

        if (this.client === null || this.client.connected === false) {
            return;
        }
        await this.client.publishAsync(topic, payload, {qos: 1, retain: true});
    }

    protected async remove(id: string): Promise<void> {
        const topics = [`${this.discoveryPrefix}/sensor/dev_stats/${id}/config`, `${this.baseTopic}/state/${id}`];

        // an empty retained message deletes the retained one and the entity in Home Assistant, it is kept to be re-sent
        // after a reconnect in case the broker was not reachable
        for (const topic of topics) {
            await this.publishRetained(topic, '');
        }
    }

    /** Returns the aggregates that lost a member. */
    protected async removeStale(source: string, ids: string[]): Promise<AggregateEnum[]> {
        const known    = this.store.get<Record<string, string[]>>(STORE_KEY, {});
        const current  = new Set(ids);
        const removed  = (known[source] ?? []).filter((id) => current.has(id) === false);
        const affected = new Set<AggregateEnum>();

        for (const id of removed) {
            this.logger.info(`Removing entity ${id}`);
            await this.remove(id);

            for (const [aggregate, members] of this.aggregates) {
                if (members.delete(id)) {
                    affected.add(aggregate);
                }
            }
        }

        this.store.set(STORE_KEY, {...known, [source]: ids});

        return [...affected];
    }

    protected async republish(): Promise<void> {
        if (this.client === null || this.client.connected === false) {
            return;
        }

        for (const [topic, payload] of this.published) {
            await this.client.publishAsync(topic, payload, {qos: 1, retain: true});
        }
    }
}
