import {describe, expect, it} from 'vitest';
import CSVParser from '@/service/parser/CSVParser';

const CSV = 'Date,Package Name,Daily Device Installs,Active Device Installs\r\n2026-12-01,com.marco.starker.coocader,4,120\r\n2026-12-02,com.marco.starker.coocader,2,121\r\n';

function utf16le(content: string): Uint8Array {
    return new Uint8Array([0xff, 0xfe, ...Buffer.from(content, 'utf16le')]);
}

describe('CSVParser', () => {
    it('decodes UTF-16 LE with BOM as written by Google Play', () => {
        expect(CSVParser.decode(utf16le(CSV))).toBe(CSV);
    });

    it('decodes UTF-8 with and without BOM', () => {
        expect(CSVParser.decode(new Uint8Array(Buffer.from(`﻿${CSV}`, 'utf8')))).toBe(CSV);
        expect(CSVParser.decode(new Uint8Array(Buffer.from(CSV, 'utf8')))).toBe(CSV);
    });

    it('parses rows keyed by the header', () => {
        expect(CSVParser.parse(CSV)).toEqual([
            {'Active Device Installs': '120', 'Daily Device Installs': '4', 'Date': '2026-12-01', 'Package Name': 'com.marco.starker.coocader'},
            {'Active Device Installs': '121', 'Daily Device Installs': '2', 'Date': '2026-12-02', 'Package Name': 'com.marco.starker.coocader'},
        ]);
    });

    it('supports quoted fields', () => {
        expect(CSVParser.parse('a,b\n"x, ""y""","line\nbreak"')).toEqual([{a: 'x, "y"', b: 'line\nbreak'}]);
    });
});
