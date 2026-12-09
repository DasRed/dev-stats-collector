import DevStatsException from '@/service/exception/DevStatsException';
import DevStatsExceptionHTTP from '@/service/exception/DevStatsExceptionHTTP';

export default class DevStatsExceptionConnection extends DevStatsException {
    public readonly error: unknown;
    public readonly url: string;

    constructor(url: string, error: unknown) {
        const safeURL = DevStatsExceptionHTTP.maskURL(url);
        super(`Request to ${safeURL} failed: ${error instanceof Error ? error.message : String(error)}`);

        this.error = error;
        this.url   = safeURL;
    }
}
