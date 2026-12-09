import {createPrivateKey, type KeyObject, sign} from 'node:crypto';
import DevStatsExceptionAuthentication from '@/service/exception/DevStatsExceptionAuthentication';

interface AppStoreConnectAuthConstructorOptionInterface {
    issuerId: string;
    keyId: string;
    /** Content of the .p8 file. */
    privateKey: string;
}

/** JWT (ES256) for the App Store Connect API, valid for 20 minutes at most, renewed after 15. */
export default class AppStoreConnectAuth {
    protected cached: {expires: number; token: string} | null = null;
    protected readonly issuerId: string;
    protected readonly key: KeyObject;
    protected readonly keyId: string;

    constructor({issuerId, keyId, privateKey}: AppStoreConnectAuthConstructorOptionInterface) {
        this.issuerId = issuerId;
        this.keyId    = keyId;

        try {
            this.key = createPrivateKey(privateKey);
        }
        catch {
            throw new DevStatsExceptionAuthentication('DEV_STATS_APP_STORE_PRIVATE_KEY is not a valid .p8 key (base64 encoded).');
        }
    }

    getToken(): string {
        const now = Math.floor(Date.now() / 1000);
        if (this.cached !== null && this.cached.expires > now) {
            return this.cached.token;
        }

        const header  = Buffer.from(JSON.stringify({alg: 'ES256', kid: this.keyId, typ: 'JWT'})).toString('base64url');
        const payload = Buffer.from(JSON.stringify({aud: 'appstoreconnect-v1', exp: now + 1200, iat: now, iss: this.issuerId})).toString('base64url');
        // JWT needs the raw r|s signature, not the DER encoding Node.js uses by default
        const signature = sign('sha256', Buffer.from(`${header}.${payload}`), {dsaEncoding: 'ieee-p1363', key: this.key}).toString('base64url');

        this.cached = {expires: now + 900, token: `${header}.${payload}.${signature}`};

        return this.cached.token;
    }
}
