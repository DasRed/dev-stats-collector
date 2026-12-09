import LogLevelEnum from '@/enum/LogLevelEnum';

const LEVEL_ORDER: Record<LogLevelEnum, number> = {
    [LogLevelEnum.DEBUG]: 10,
    [LogLevelEnum.INFO]:  20,
    [LogLevelEnum.WARN]:  30,
    [LogLevelEnum.ERROR]: 40,
};

export default class Logger {
    protected readonly level: LogLevelEnum;
    protected readonly scope: string;

    constructor(level: LogLevelEnum, scope: string = 'app') {
        this.level = level;
        this.scope = scope;
    }

    child(scope: string): Logger {
        return new Logger(this.level, scope);
    }

    debug(message: string): void {
        this.write(LogLevelEnum.DEBUG, message);
    }

    error(message: string, error?: unknown): void {
        this.write(LogLevelEnum.ERROR, error === undefined ? message : `${message}: ${Logger.errorMessage(error)}`);
    }

    static errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    info(message: string): void {
        this.write(LogLevelEnum.INFO, message);
    }

    warn(message: string, error?: unknown): void {
        this.write(LogLevelEnum.WARN, error === undefined ? message : `${message}: ${Logger.errorMessage(error)}`);
    }

    protected write(level: LogLevelEnum, message: string): void {
        if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) {
            return;
        }

        const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
        if (level === LogLevelEnum.ERROR || level === LogLevelEnum.WARN) {
            console.error(line);

            return;
        }
        console.log(line);
    }
}
