import DevStatsException from '@/service/exception/DevStatsException';

export default class DevStatsExceptionParse extends DevStatsException {
    public readonly data: string;

    constructor(message: string, data: string = '') {
        super(message);

        this.data = data;
    }
}
