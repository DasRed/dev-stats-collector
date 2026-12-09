import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import AggregateEnum from '@/enum/AggregateEnum';
import LogLevelEnum from '@/enum/LogLevelEnum';
import type EntityInterface from '@/model/EntityInterface';
import HomeAssistantPublisher from '@/service/homeassistant/HomeAssistantPublisher';
import JSONFileStore from '@/service/JSONFileStore';
import Logger from '@/service/Logger';

class TestPublisher extends HomeAssistantPublisher {
    payload(topic: string): unknown {
        const payload = this.published.get(topic);

        return payload === undefined || payload === '' ? payload : JSON.parse(payload);
    }
}

function createPublisher(): TestPublisher {
    const logger = new Logger(LogLevelEnum.ERROR);

    return new TestPublisher({
        baseTopic:       'dev-stats',
        days:            2,
        discoveryPrefix: 'homeassistant',
        logger,
        statusTopic:     'homeassistant/status',
        store:           new JSONFileStore(join(mkdtempSync(join(tmpdir(), 'dsc-')), 'store.json'), logger),
        version:         '1.2.3',
    });
}

function entity(id: string, values: number[]): EntityInterface {
    const series = values.map((value, index) => ({date: `2026-12-0${index + 1}`, value}));

    return {
        aggregate:  AggregateEnum.NPM_DOWNLOADS,
        device:     {id: `npm_${id}`, model: 'npm package', name: `npm ${id}`, url: `https://www.npmjs.com/package/${id}`},
        id:         `npm_${id}_downloads`,
        name:       'Downloads',
        series,
        stateClass: 'measurement',
        unit:       'downloads',
        value:      values.reduce((total, value) => total + value, 0),
    };
}

describe('HomeAssistantPublisher', () => {
    it('creates discovery config and state', async () => {
        const publisher = createPublisher();
        await publisher.publish('npm', [entity('a', [1, 2])]);

        expect(publisher.payload('homeassistant/sensor/dev_stats/npm_a_downloads/config')).toMatchObject({
            availability_topic:    'dev-stats/bridge/state',
            default_entity_id:     'sensor.dev_stats_npm_a_downloads',
            device:                {configuration_url: 'https://www.npmjs.com/package/a', identifiers: ['dev_stats_npm_a'], name: 'npm a', sw_version: '1.2.3'},
            json_attributes_topic: 'dev-stats/state/npm_a_downloads',
            state_class:           'measurement',
            state_topic:           'dev-stats/state/npm_a_downloads',
            unique_id:             'dev_stats_npm_a_downloads',
            unit_of_measurement:   'downloads',
        });
        expect(publisher.payload('dev-stats/state/npm_a_downloads')).toEqual({
            attributes: {series: [{date: '2026-12-01', value: 1}, {date: '2026-12-02', value: 2}]},
            state:      3,
        });
    });

    it('sums aggregates over all members and drops removed entities', async () => {
        const publisher = createPublisher();
        await publisher.publish('npm', [entity('a', [1, 2]), entity('b', [10, 20])]);

        expect(publisher.payload('dev-stats/state/total_npm_downloads')).toMatchObject({state: 33});

        await publisher.publish('npm', [entity('a', [1, 2])]);

        expect(publisher.payload('dev-stats/state/total_npm_downloads')).toMatchObject({state: 3});
        expect(publisher.payload('homeassistant/sensor/dev_stats/npm_b_downloads/config')).toBe('');
        expect(publisher.payload('dev-stats/state/npm_b_downloads')).toBe('');
    });
});
