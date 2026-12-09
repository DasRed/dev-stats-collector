export default class Slug {
    /** Lowercase with underscores, usable in entity ids and MQTT topics: "@dasred/js-bbcode" → "dasred_js_bbcode". */
    static create(value: string): string {
        return value.toLowerCase()
                    .replace(/[^a-z0-9]+/g, '_')
                    .replace(/^_+|_+$/g, '');
    }
}
