import DevStatsExceptionConnection from '@/service/exception/DevStatsExceptionConnection';
import DevStatsExceptionHTTP from '@/service/exception/DevStatsExceptionHTTP';

export default abstract class APIClient {
    protected readonly timeout: number;

    constructor(timeout: number = 30000) {
        this.timeout = timeout;
    }

    /** Throws for every status that is not ok and not explicitly allowed (e.g. 304 or 404). */
    protected async request(url: string, init: RequestInit = {}, allowedStatus: number[] = []): Promise<Response> {
        let response: Response;
        try {
            response = await fetch(url, {
                cache:  'no-cache',
                ...init,
                signal: AbortSignal.timeout(this.timeout),
            });
        }
        catch (error) {
            throw new DevStatsExceptionConnection(url, error);
        }

        if (response.ok === false && allowedStatus.includes(response.status) === false) {
            let body = '';
            try {
                body = (await response.text()).slice(0, 500);
            }
            catch {
                body = '';
            }

            throw new DevStatsExceptionHTTP(url, response.status, body);
        }

        return response;
    }

    protected async requestJSON<T>(url: string, init: RequestInit = {}): Promise<T> {
        const response = await this.request(url, init);

        return response.json() as Promise<T>;
    }
}
