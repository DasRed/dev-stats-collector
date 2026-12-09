import {createSign} from 'node:crypto';
import DevStatsExceptionAuthentication from '@/service/exception/DevStatsExceptionAuthentication';
import APIClient from '@/service/http/APIClient';

interface ServiceAccountKeyInterface {
    client_email: string;
    private_key: string;
    token_uri?: string;
}

interface TokenInterface {
    expires: number;
    token: string;
}

/** OAuth access tokens for a Google service account (JWT bearer flow), cached per scope set until shortly before they expire. */
export default class GoogleServiceAccountAuth extends APIClient {
    protected readonly key: ServiceAccountKeyInterface;
    protected readonly tokens: Map<string, TokenInterface> = new Map();

    get email(): string {
        return this.key.client_email;
    }

    constructor(keyJSON: string) {
        super();

        let key: Partial<ServiceAccountKeyInterface>;
        try {
            key = JSON.parse(keyJSON) as Partial<ServiceAccountKeyInterface>;
        }
        catch {
            throw new DevStatsExceptionAuthentication('DEV_STATS_GOOGLE_SERVICE_ACCOUNT is not a valid JSON key (base64 encoded) of a service account.');
        }
        if (typeof key.client_email !== 'string' || typeof key.private_key !== 'string') {
            throw new DevStatsExceptionAuthentication('DEV_STATS_GOOGLE_SERVICE_ACCOUNT misses client_email or private_key.');
        }

        this.key = {client_email: key.client_email, private_key: key.private_key, token_uri: key.token_uri};
    }

    protected createAssertion(scope: string, audience: string): string {
        const now     = Math.floor(Date.now() / 1000);
        const header  = Buffer.from(JSON.stringify({alg: 'RS256', typ: 'JWT'})).toString('base64url');
        const payload = Buffer.from(JSON.stringify({aud: audience, exp: now + 3600, iat: now, iss: this.key.client_email, scope})).toString('base64url');
        const signer  = createSign('RSA-SHA256');

        signer.update(`${header}.${payload}`);

        return `${header}.${payload}.${signer.sign(this.key.private_key, 'base64url')}`;
    }

    async getAccessToken(scopes: string[]): Promise<string> {
        const scope  = scopes.join(' ');
        const cached = this.tokens.get(scope);
        if (cached !== undefined && cached.expires > Date.now()) {
            return cached.token;
        }

        const tokenURI = this.key.token_uri ?? 'https://oauth2.googleapis.com/token';
        const response = await this.requestJSON<{access_token: string; expires_in: number}>(tokenURI, {
            body:    new URLSearchParams({
                assertion:  this.createAssertion(scope, tokenURI),
                grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            }),
            method:  'POST',
        });

        // renew one minute before the token expires
        this.tokens.set(scope, {expires: Date.now() + (response.expires_in - 60) * 1000, token: response.access_token});

        return response.access_token;
    }
}
