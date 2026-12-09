import DevStatsExceptionParse from '@/service/exception/DevStatsExceptionParse';

export default class BingDateParser {
    /** WCF JSON date "/Date(1399014000000-0700)/" → ISO date in the time zone given by the offset. */
    static parse(value: string): string {
        const match = /\/Date\((-?\d+)([+-]\d{4})?\)\//.exec(value);
        if (match === null) {
            throw new DevStatsExceptionParse(`Unknown Bing date "${value}".`, value);
        }

        const milliseconds = Number(match[1]);
        const offset       = match[2];
        let offsetMinutes  = 0;
        if (offset !== undefined) {
            const sign    = offset.startsWith('-') ? -1 : 1;
            offsetMinutes = sign * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(3, 5)));
        }

        return new Date(milliseconds + offsetMinutes * 60000).toISOString().slice(0, 10);
    }
}
