export default class CSVParser {
    /** Google Play reports are UTF-16 LE with BOM; UTF-16 BE and UTF-8 are detected by their BOM as well. */
    static decode(buffer: Uint8Array): string {
        if (buffer[0] === 0xff && buffer[1] === 0xfe) {
            return new TextDecoder('utf-16le').decode(buffer.subarray(2));
        }
        if (buffer[0] === 0xfe && buffer[1] === 0xff) {
            return new TextDecoder('utf-16be').decode(buffer.subarray(2));
        }

        return new TextDecoder('utf-8').decode(buffer).replace(/^﻿/, '');
    }

    /** Rows as objects keyed by the header; quoted fields with commas, quotes and line breaks are supported. */
    static parse(content: string): Record<string, string>[] {
        const records = CSVParser.records(content);
        const header  = records.shift()?.map((column) => column.trim()) ?? [];

        return records.filter((record) => record.some((field) => field.trim() !== ''))
                      .map((record) => Object.fromEntries(header.map((column, index) => [column, record[index]?.trim() ?? ''])));
    }

    protected static records(content: string): string[][] {
        const records: string[][] = [];
        let record: string[]      = [];
        let field                 = '';
        let quoted                = false;

        for (let index = 0; index < content.length; index++) {
            const char = content[index];

            if (quoted) {
                if (char === '"' && content[index + 1] === '"') {
                    field += '"';
                    index++;
                }
                else if (char === '"') {
                    quoted = false;
                }
                else {
                    field += char;
                }
                continue;
            }

            if (char === '"') {
                quoted = true;
            }
            else if (char === ',') {
                record.push(field);
                field = '';
            }
            else if (char === '\n' || char === '\r') {
                if (char === '\r' && content[index + 1] === '\n') {
                    index++;
                }
                record.push(field);
                records.push(record);
                record = [];
                field  = '';
            }
            else {
                field += char;
            }
        }

        if (field !== '' || record.length > 0) {
            record.push(field);
            records.push(record);
        }

        return records;
    }
}
