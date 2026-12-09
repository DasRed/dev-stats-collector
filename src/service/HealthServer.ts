import {createServer, type Server} from 'node:http';
import SourceStatusEnum from '@/enum/SourceStatusEnum';
import type CollectorScheduler from '@/service/CollectorScheduler';
import type HomeAssistantPublisher from '@/service/homeassistant/HomeAssistantPublisher';

interface HealthServerConstructorOptionInterface {
    host: string;
    port: number;
    publisher: HomeAssistantPublisher;
    scheduler: CollectorScheduler;
}

/** GET /health: 200 while MQTT is connected, 503 otherwise; the body lists the status of every source. */
export default class HealthServer {
    protected readonly host: string;
    protected readonly port: number;
    protected readonly publisher: HomeAssistantPublisher;
    protected readonly scheduler: CollectorScheduler;
    protected server: Server | null = null;

    constructor({host, port, publisher, scheduler}: HealthServerConstructorOptionInterface) {
        this.host      = host;
        this.port      = port;
        this.publisher = publisher;
        this.scheduler = scheduler;
    }

    async start(): Promise<void> {
        this.server = createServer((request, response) => {
            if (request.method !== 'GET' || request.url !== '/health') {
                response.writeHead(404, {'content-type': 'application/json'});
                response.end(JSON.stringify({error: 'Not found.'}));

                return;
            }

            const sources = this.scheduler.status;
            const healthy = this.publisher.connected;

            response.writeHead(healthy ? 200 : 503, {'content-type': 'application/json'});
            response.end(JSON.stringify({
                errors: Object.values(sources).filter((source) => source.status === SourceStatusEnum.ERROR).length,
                mqtt:   healthy,
                sources,
            }));
        });

        await new Promise<void>((resolve) => this.server?.listen(this.port, this.host, resolve));
    }

    async stop(): Promise<void> {
        const server = this.server;
        if (server === null) {
            return;
        }

        await new Promise<void>((resolve) => server.close(() => resolve()));
        this.server = null;
    }
}
