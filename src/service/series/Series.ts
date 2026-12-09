import type SeriesPointInterface from '@/model/SeriesPointInterface';

export default class Series {
    /** One point per date, dates without a value get 0. */
    static fromMap(values: Map<string, number>, dates: string[]): SeriesPointInterface[] {
        return dates.map((date) => ({date, value: values.get(date) ?? 0}));
    }

    static last(series: SeriesPointInterface[]): SeriesPointInterface | null {
        return series.at(-1) ?? null;
    }

    /** The latest date, null for an empty list. */
    static latestDate(dates: Iterable<string>): string | null {
        let latest: string | null = null;
        for (const date of dates) {
            if (latest === null || date > latest) {
                latest = date;
            }
        }

        return latest;
    }

    /** Sums several series by date, the result is sorted by date. */
    static merge(seriesList: SeriesPointInterface[][]): SeriesPointInterface[] {
        const values = new Map<string, number>();
        for (const series of seriesList) {
            for (const point of series) {
                values.set(point.date, (values.get(point.date) ?? 0) + point.value);
            }
        }

        return [...values.entries()].sort(([a], [b]) => a.localeCompare(b))
                                    .map(([date, value]) => ({date, value}));
    }

    static sum(series: SeriesPointInterface[]): number {
        return series.reduce((total, point) => total + point.value, 0);
    }

    static sumLast(series: SeriesPointInterface[], count: number): number {
        return Series.sum(series.slice(-count));
    }
}
