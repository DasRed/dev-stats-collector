import {DateTime} from 'luxon';

export default class DayRange {
    /** `count` ISO dates in ascending order, the last one is `end`. */
    static days(end: string, count: number): string[] {
        const last   = DateTime.fromISO(end, {zone: 'utc'});
        const result = [];

        for (let offset = count - 1; offset >= 0; offset--) {
            result.push(last.minus({days: offset}).toISODate() as string);
        }

        return result;
    }

    static shift(date: string, days: number): string {
        return DateTime.fromISO(date, {zone: 'utc'})
                       .plus({days})
                       .toISODate() as string;
    }

    static today(): string {
        return DateTime.utc().toISODate();
    }
}
