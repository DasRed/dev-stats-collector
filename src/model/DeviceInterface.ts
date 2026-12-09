export default interface DeviceInterface {
    /** Unique within the collector, becomes part of the Home Assistant device identifier. */
    id: string;
    model: string;
    name: string;
    /** Shown in Home Assistant as "Visit" link of the device. */
    url?: string;
}
