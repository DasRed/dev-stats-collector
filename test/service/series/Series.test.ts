import {describe, expect, it} from 'vitest';
import Series from '@/service/series/Series';

describe('Series', () => {
    it('fills missing dates with 0', () => {
        const series = Series.fromMap(new Map([['2026-12-01', 3], ['2026-12-03', 5]]), ['2026-12-01', '2026-12-02', '2026-12-03']);

        expect(series).toEqual([{date: '2026-12-01', value: 3}, {date: '2026-12-02', value: 0}, {date: '2026-12-03', value: 5}]);
    });

    it('sums all and the last points', () => {
        const series = [{date: '2026-12-01', value: 1}, {date: '2026-12-02', value: 2}, {date: '2026-12-03', value: 4}];

        expect(Series.sum(series)).toBe(7);
        expect(Series.sumLast(series, 2)).toBe(6);
        expect(Series.last(series)).toEqual({date: '2026-12-03', value: 4});
        expect(Series.last([])).toBeNull();
    });

    it('merges series by date in date order', () => {
        const merged = Series.merge([
            [{date: '2026-12-02', value: 1}, {date: '2026-12-03', value: 2}],
            [{date: '2026-12-01', value: 5}, {date: '2026-12-03', value: 3}],
        ]);

        expect(merged).toEqual([{date: '2026-12-01', value: 5}, {date: '2026-12-02', value: 1}, {date: '2026-12-03', value: 5}]);
    });

    it('finds the latest date', () => {
        expect(Series.latestDate(['2026-11-30', '2026-12-02', '2026-12-01'])).toBe('2026-12-02');
        expect(Series.latestDate([])).toBeNull();
    });
});
