import collectors from '@/lib/collectors';
import logger from '@/lib/logger';
import publisher from '@/lib/publisher';
import CollectorScheduler from '@/service/CollectorScheduler';

const scheduler = new CollectorScheduler({collectors, logger, publisher});

export default scheduler;
