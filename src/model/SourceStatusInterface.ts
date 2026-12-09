import type SourceStatusEnum from '@/enum/SourceStatusEnum';

export default interface SourceStatusInterface {
    durationMs: number | null;
    entities: number;
    lastAttempt: string | null;
    lastError: string | null;
    lastSuccess: string | null;
    status: SourceStatusEnum;
}
