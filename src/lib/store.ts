import {join} from 'node:path';
import config from '@/config';
import logger from '@/lib/logger';
import JSONFileStore from '@/service/JSONFileStore';

const store = new JSONFileStore(join(config.server.dataPath, 'store.json'), logger.child('store'));

export default store;
