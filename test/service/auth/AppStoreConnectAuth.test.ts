import {generateKeyPairSync, verify} from 'node:crypto';
import {describe, expect, it} from 'vitest';
import AppStoreConnectAuth from '@/service/auth/AppStoreConnectAuth';
import DevStatsExceptionAuthentication from '@/service/exception/DevStatsExceptionAuthentication';

describe('AppStoreConnectAuth', () => {
    it('creates an ES256 JWT with raw signature', () => {
        const {privateKey, publicKey} = generateKeyPairSync('ec', {namedCurve: 'P-256'});
        const auth                    = new AppStoreConnectAuth({issuerId: 'issuer', keyId: 'KEY123', privateKey: privateKey.export({format: 'pem', type: 'pkcs8'}).toString()});
        const token                   = auth.getToken();
        const [header, payload, signature] = token.split('.') as [string, string, string];

        expect(JSON.parse(Buffer.from(header, 'base64url').toString())).toEqual({alg: 'ES256', kid: 'KEY123', typ: 'JWT'});
        expect(JSON.parse(Buffer.from(payload, 'base64url').toString())).toMatchObject({aud: 'appstoreconnect-v1', iss: 'issuer'});
        expect(Buffer.from(signature, 'base64url')).toHaveLength(64);
        expect(verify('sha256', Buffer.from(`${header}.${payload}`), {dsaEncoding: 'ieee-p1363', key: publicKey}, Buffer.from(signature, 'base64url'))).toBe(true);
        expect(auth.getToken()).toBe(token);
    });

    it('rejects an invalid key', () => {
        expect(() => new AppStoreConnectAuth({issuerId: 'issuer', keyId: 'KEY123', privateKey: 'nope'})).toThrow(DevStatsExceptionAuthentication);
    });
});
