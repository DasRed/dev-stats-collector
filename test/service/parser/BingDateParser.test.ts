import {describe, expect, it} from 'vitest';
import DevStatsExceptionParse from '@/service/exception/DevStatsExceptionParse';
import BingDateParser from '@/service/parser/BingDateParser';

describe('BingDateParser', () => {
    it('uses the time zone of the offset', () => {
        // 2014-05-02T07:00:00Z is midnight in UTC-7
        expect(BingDateParser.parse('/Date(1399014000000-0700)/')).toBe('2014-05-02');
        expect(BingDateParser.parse('/Date(1399010400000-0700)/')).toBe('2014-05-01');
    });

    it('parses dates without offset as UTC', () => {
        expect(BingDateParser.parse('/Date(1399100400000)/')).toBe('2014-05-03');
    });

    it('throws for unknown formats', () => {
        expect(() => BingDateParser.parse('2014-05-02')).toThrow(DevStatsExceptionParse);
    });
});
