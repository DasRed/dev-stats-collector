export default class ListParser {
    /** Comma or newline separated list, empty entries are dropped. */
    static parse(value: string): string[] {
        return value.split(/[,\n]/)
                    .map((entry) => entry.trim())
                    .filter((entry) => entry !== '');
    }

    /** List of `key=value` pairs, entries without `=` are dropped. */
    static parseMap(value: string): Map<string, string> {
        const result = new Map<string, string>();

        for (const entry of ListParser.parse(value)) {
            const index = entry.indexOf('=');
            if (index <= 0) {
                continue;
            }
            result.set(entry.slice(0, index).trim(), entry.slice(index + 1).trim());
        }

        return result;
    }
}
