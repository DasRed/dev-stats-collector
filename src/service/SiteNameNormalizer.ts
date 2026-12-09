export default class SiteNameNormalizer {
    /** Same host for Search Console and Bing: "sc-domain:example.com", "https://www.example.com/" → "example.com". */
    static host(site: string): string {
        const value = site.startsWith('sc-domain:') ? site.slice('sc-domain:'.length) : site;

        let host = value;
        try {
            host = new URL(value.includes('://') ? value : `https://${value}`).hostname;
        }
        catch {
            host = value;
        }

        return host.toLowerCase().replace(/^www\./, '');
    }
}
