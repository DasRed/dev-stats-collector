import config from '@/config';
import publisher from '@/lib/publisher';
import scheduler from '@/lib/scheduler';
import HealthServer from '@/service/HealthServer';

const healthServer = new HealthServer({host: config.server.host, port: config.server.port, publisher, scheduler});

export default healthServer;
