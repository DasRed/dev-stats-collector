import {describe, expect, it} from 'vitest';
import DayRange from '@/service/date/DayRange';

describe('DayRange', () => {
    it('returns the days up to the end in ascending order', () => {
        expect(DayRange.days('2026-12-02', 3)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
    });

    it('shifts across month and year boundaries', () => {
        expect(DayRange.shift('2026-12-31', 1)).toBe('2027-01-01');
        expect(DayRange.shift('2026-03-01', -1)).toBe('2026-02-28');
    });

    it('returns today as ISO date', () => {
        expect(DayRange.today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
});
