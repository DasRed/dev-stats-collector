import type DeviceInterface from '@/model/DeviceInterface';
import Slug from '@/service/Slug';

export default class WebsiteDeviceFactory {
    /** Search Console and Bing share one device per host. */
    static create(host: string): DeviceInterface {
        return {id: `website_${Slug.create(host)}`, model: 'Website', name: host, url: `https://${host}`};
    }
}
