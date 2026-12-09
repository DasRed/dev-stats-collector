import {describe, expect, it} from 'vitest';
import DevStatsExceptionParse from '@/service/exception/DevStatsExceptionParse';
import AppStoreSalesReportParser from '@/service/parser/AppStoreSalesReportParser';

const HEADER = ['Provider', 'Provider Country', 'SKU', 'Developer', 'Title', 'Version', 'Product Type Identifier', 'Units', 'Developer Proceeds', 'Begin Date', 'End Date', 'Customer Currency', 'Country Code', 'Currency of Proceeds', 'Apple Identifier', 'Customer Price', 'Promo Code', 'Parent Identifier'].join('\t');

function row(type: string, units: number, appleId: string): string {
    return ['APPLE', 'US', 'sku', 'Marco Starker', 'App', '1.0', type, String(units), '0', '12/07/2026', '12/07/2026', 'EUR', 'DE', 'EUR', appleId, '0', ' ', ' '].join('\t');
}

describe('AppStoreSalesReportParser', () => {
    it('counts downloads, redownloads and updates per app', () => {
        const tsv = [
            HEADER,
            row('1F', 3, '1080981061'),
            row('1F', 2, '1080981061'),
            row('3F', 1, '1080981061'),
            row('7F', 10, '1080981061'),
            row('F1', 4, '6840408156'),
            row('F7', 1, '6840408156'),
            row('IA1', 5, '999'),
            '',
        ].join('\n');

        const result = AppStoreSalesReportParser.parse(tsv);

        expect(result.get('1080981061')).toEqual({downloads: 5, redownloads: 1, updates: 10});
        expect(result.get('6840408156')).toEqual({downloads: 4, redownloads: 0, updates: 1});
        expect(result.has('999')).toBe(false);
    });

    it('returns an empty map for an empty report', () => {
        expect(AppStoreSalesReportParser.parse('').size).toBe(0);
    });

    it('throws when columns are missing', () => {
        expect(() => AppStoreSalesReportParser.parse('Provider\tUnits\nAPPLE\t1')).toThrow(DevStatsExceptionParse);
    });
});
