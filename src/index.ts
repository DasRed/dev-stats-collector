import config from '@/config';
import collectors from '@/lib/collectors';
import healthServer from '@/lib/healthServer';
import logger from '@/lib/logger';
import publisher from '@/lib/publisher';
import scheduler from '@/lib/scheduler';
import store from '@/lib/store';
import version from '@/lib/version';

const sources = collectors.map((collector) => collector.name).join(', ');

logger.info(`dev-stats-collector ${version}, sources: ${sources === '' ? 'none' : sources}`);
if (collectors.length === 0) {
    logger.warn('No source is configured, see .env.example');
}

publisher.connect(config.mqtt);
await healthServer.start();
scheduler.start();

let stopping = false;

async function shutdown(signal: string): Promise<void> {
    if (stopping) {
        return;
    }
    stopping = true;

    logger.info(`${signal} received, shutting down`);
    scheduler.stop();
    store.flush();
    await healthServer.stop();
    await publisher.disconnect();
    process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
