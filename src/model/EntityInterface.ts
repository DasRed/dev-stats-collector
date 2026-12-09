import type AggregateEnum from '@/enum/AggregateEnum';
import type DeviceInterface from '@/model/DeviceInterface';
import type SeriesPointInterface from '@/model/SeriesPointInterface';

export default interface EntityInterface {
    /** The series of this entity is added to the total series of this aggregate. */
    aggregate?: AggregateEnum;
    attributes?: Record<string, unknown>;
    device: DeviceInterface;
    deviceClass?: string;
    icon?: string;
    /** Unique over all collectors, becomes unique_id and entity_id in Home Assistant. */
    id: string;
    name: string;
    precision?: number;
    /** Daily values, published as attribute "series". */
    series?: SeriesPointInterface[];
    stateClass?: string;
    unit?: string;
    value: number | string | null;
}
