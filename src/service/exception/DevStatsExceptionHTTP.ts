import DevStatsException from '@/service/exception/DevStatsException';

export default class DevStatsExceptionHTTP extends DevStatsException {
    public readonly body: string;
    public readonly status: number;
    public readonly url: string;

    constructor(url: string, status: number, body: string) {
        const safeURL = DevStatsExceptionHTTP.maskURL(url);
        super(`HTTP ${status} for ${safeURL}${body === '' ? '' : `: ${body}`}`);

        this.body   = body;
        this.status = status;
        this.url    = safeURL;
    }

    /** API keys in query strings (Bing) must never reach logs or Home Assistant. */
    static maskURL(url: string): string {
        return url.replace(/([?&](?:apikey|key|token)=)[^&]*/gi, '$1***');
    }
}
