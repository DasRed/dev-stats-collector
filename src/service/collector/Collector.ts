import type EntityInterface from '@/model/EntityInterface';

export default abstract class Collector {
    /** Short identifier, used in topics, entity ids and logs (e.g. "npm"). */
    readonly id: string;
    /** Milliseconds between two runs. */
    readonly interval: number;
    readonly name: string;

    constructor(id: string, name: string, interval: number) {
        this.id       = id;
        this.interval = interval;
        this.name     = name;
    }

    /** Every entity of this source; entities that are missing compared to the last run are removed from Home Assistant. */
    abstract collect(): Promise<EntityInterface[]>;

    /** Milliseconds until the next run, collectors can poll faster while something is going on. */
    nextInterval(): number {
        return this.interval;
    }
}
