import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import type Logger from '@/service/Logger';

/**
 * Small persistent key value store for caches that are expensive to rebuild (daily App Store reports, GitHub runs,
 * published entities). Writes are debounced and atomic (temp file + rename).
 */
export default class JSONFileStore {
    protected readonly data: Map<string, unknown> = new Map();
    protected readonly file: string;
    protected readonly logger: Logger;
    protected saveTimer: NodeJS.Timeout | null = null;

    constructor(file: string, logger: Logger) {
        this.file   = file;
        this.logger = logger;

        this.load();
    }

    flush(): void {
        if (this.saveTimer !== null) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }

        try {
            mkdirSync(dirname(this.file), {recursive: true});
            writeFileSync(`${this.file}.tmp`, JSON.stringify(Object.fromEntries(this.data)));
            renameSync(`${this.file}.tmp`, this.file);
        }
        catch (error) {
            this.logger.error(`Could not write ${this.file}`, error);
        }
    }

    get<T>(key: string, defaultValue: T): T {
        return (this.data.get(key) as T | undefined) ?? defaultValue;
    }

    protected load(): void {
        if (existsSync(this.file) === false) {
            return;
        }

        try {
            const content = JSON.parse(readFileSync(this.file, 'utf8')) as Record<string, unknown>;
            for (const [key, value] of Object.entries(content)) {
                this.data.set(key, value);
            }
        }
        catch (error) {
            this.logger.warn(`Could not read ${this.file}, starting with an empty store`, error);
        }
    }

    set<T>(key: string, value: T): this {
        this.data.set(key, value);

        if (this.saveTimer === null) {
            this.saveTimer = setTimeout(() => this.flush(), 2000);
        }

        return this;
    }
}
