import type AppStoreDayCountsInterface from '@/model/appstore/AppStoreDayCountsInterface';
import DevStatsExceptionParse from '@/service/exception/DevStatsExceptionParse';

// product type identifiers, see App Store Connect Help → Reference → Product type identifiers
const DOWNLOADS   = ['1', '1E', '1EP', '1EU', '1F', '1T', 'F1'];
const REDOWNLOADS = ['3', '3F', '3T', 'F3'];
const UPDATES     = ['7', '7F', '7T', 'F7'];

export default class AppStoreSalesReportParser {
    /** Units per app (key: Apple Identifier) of one daily Summary Sales Report (TSV); In-App Purchases are ignored. */
    static parse(tsv: string): Map<string, AppStoreDayCountsInterface> {
        const lines  = tsv.split(/\r?\n/).filter((line) => line.trim() !== '');
        const header = lines.shift()?.split('\t').map((column) => column.trim());
        if (header === undefined) {
            return new Map();
        }

        const columnId    = header.indexOf('Apple Identifier');
        const columnType  = header.indexOf('Product Type Identifier');
        const columnUnits = header.indexOf('Units');
        if (columnId === -1 || columnType === -1 || columnUnits === -1) {
            throw new DevStatsExceptionParse('Summary Sales Report misses the columns Apple Identifier, Product Type Identifier or Units.', header.join('\t'));
        }

        const result = new Map<string, AppStoreDayCountsInterface>();
        for (const line of lines) {
            const columns = line.split('\t');
            const id      = columns[columnId]?.trim() ?? '';
            const type    = columns[columnType]?.trim() ?? '';
            const units   = Number(columns[columnUnits] ?? 0);
            if (id === '' || Number.isFinite(units) === false) {
                continue;
            }

            const counts = result.get(id) ?? {downloads: 0, redownloads: 0, updates: 0};
            if (DOWNLOADS.includes(type)) {
                counts.downloads += units;
            }
            else if (REDOWNLOADS.includes(type)) {
                counts.redownloads += units;
            }
            else if (UPDATES.includes(type)) {
                counts.updates += units;
            }
            else {
                continue;
            }
            result.set(id, counts);
        }

        return result;
    }
}
