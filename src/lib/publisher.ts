import config from '@/config';
import logger from '@/lib/logger';
import store from '@/lib/store';
import version from '@/lib/version';
import HomeAssistantPublisher from '@/service/homeassistant/HomeAssistantPublisher';

const publisher = new HomeAssistantPublisher({
    baseTopic:       config.mqtt.baseTopic,
    days:            config.days,
    discoveryPrefix: config.homeAssistant.discoveryPrefix,
    logger:          logger.child('mqtt'),
    statusTopic:     config.homeAssistant.statusTopic,
    store,
    version,
});

export default publisher;
