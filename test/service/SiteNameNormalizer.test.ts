import {describe, expect, it} from 'vitest';
import SiteNameNormalizer from '@/service/SiteNameNormalizer';

describe('SiteNameNormalizer', () => {
    it.each([
        ['sc-domain:aspect42.de', 'aspect42.de'],
        ['https://www.marco-starker.de/', 'marco-starker.de'],
        ['http://Coocader.de/', 'coocader.de'],
        ['color-pong.de', 'color-pong.de'],
    ])('normalizes %s', (site, host) => {
        expect(SiteNameNormalizer.host(site)).toBe(host);
    });
});
