import APIClient from '@/service/http/APIClient';

interface NPMAPIDownloadsRangeInterface {
    downloads: {day: string; downloads: number}[];
    end: string;
    package: string;
    start: string;
}

interface NPMAPIPackumentInterface {
    'dist-tags'?: Record<string, string>;
    repository?: string | {type?: string; url?: string};
    time?: Record<string, string>;
}

export default class NPMAPIClient extends APIClient {
    /** Daily downloads, the API returns every day of the range (0 for days without downloads). */
    async getDownloads(name: string, start: string, end: string): Promise<NPMAPIDownloadsRangeInterface> {
        return this.requestJSON<NPMAPIDownloadsRangeInterface>(`https://api.npmjs.org/downloads/range/${start}:${end}/${NPMAPIClient.downloadsPath(name)}`);
    }

    async getPackument(name: string): Promise<NPMAPIPackumentInterface> {
        return this.requestJSON<NPMAPIPackumentInterface>(`https://registry.npmjs.org/${name.replace('/', '%2F')}`, {headers: {accept: 'application/json'}});
    }

    /** Scoped packages keep "@" and "/" in the path of the downloads API. */
    protected static downloadsPath(name: string): string {
        return name.split('/')
                   .map((part) => encodeURIComponent(part).replace('%40', '@'))
                   .join('/');
    }
}
