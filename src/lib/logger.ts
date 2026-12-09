import config from '@/config';
import Logger from '@/service/Logger';

const logger = new Logger(config.server.logLevel);

export default logger;
