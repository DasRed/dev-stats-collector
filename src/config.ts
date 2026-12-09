import LogLevelEnum from '@/enum/LogLevelEnum';
import env from '@/env';
import type ConfigInterface from '@/interface/ConfigInterface';
import ListParser from '@/service/ListParser';
import SecretDecoder from '@/service/SecretDecoder';

const LOG_LEVELS = Object.values(LogLevelEnum) as string[];

const logLevel = env('DEV_STATS_LOG_LEVEL', LogLevelEnum.INFO as string);
if (LOG_LEVELS.includes(logLevel) === false) {
    console.error(`Environment variable DEV_STATS_LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}, got "${logLevel}".`);
    process.exit(1);
}

// intervals are configured in seconds and used in milliseconds
const config: ConfigInterface = {
    appStore:      {
        apps:          ListParser.parse(env('DEV_STATS_APP_STORE_APPS', '')),
        interval:      env('DEV_STATS_APP_STORE_INTERVAL', 21600) * 1000,
        issuerId:      env('DEV_STATS_APP_STORE_ISSUER_ID', ''),
        keyId:         env('DEV_STATS_APP_STORE_KEY_ID', ''),
        privateKey:    SecretDecoder.decode(env('DEV_STATS_APP_STORE_PRIVATE_KEY', ''), '-----BEGIN'),
        ratingCountry: env('DEV_STATS_APP_STORE_RATING_COUNTRY', 'de'),
        reportVersion: env('DEV_STATS_APP_STORE_REPORT_VERSION', '1_0'),
        vendorNumber:  env('DEV_STATS_APP_STORE_VENDOR_NUMBER', ''),
    },
    bing:          {
        apiKey:     env('DEV_STATS_BING_API_KEY', ''),
        interval:   env('DEV_STATS_BING_INTERVAL', 3600) * 1000,
        sites:      ListParser.parse(env('DEV_STATS_BING_SITES', '')),
        topQueries: env('DEV_STATS_BING_TOP_QUERIES', 5),
    },
    days:          env('DEV_STATS_DAYS', 30),
    gitHub:        {
        activeInterval:   env('DEV_STATS_GITHUB_ACTIVE_INTERVAL', 5) * 1000,
        fullScanInterval: env('DEV_STATS_GITHUB_FULL_SCAN_INTERVAL', 300) * 1000,
        hotRepositories:  env('DEV_STATS_GITHUB_HOT_REPOSITORIES', 10),
        includeArchived:  env('DEV_STATS_GITHUB_INCLUDE_ARCHIVED', false),
        includeForks:     env('DEV_STATS_GITHUB_INCLUDE_FORKS', false),
        includePrivate:   env('DEV_STATS_GITHUB_INCLUDE_PRIVATE', true),
        interval:         env('DEV_STATS_GITHUB_INTERVAL', 10) * 1000,
        latestRuns:       env('DEV_STATS_GITHUB_LATEST_RUNS', 5),
        token:            env('DEV_STATS_GITHUB_TOKEN', ''),
    },
    google:        {
        serviceAccount: SecretDecoder.decode(env('DEV_STATS_GOOGLE_SERVICE_ACCOUNT', ''), '{'),
    },
    homeAssistant: {
        discoveryPrefix: env('DEV_STATS_HOMEASSISTANT_DISCOVERY_PREFIX', 'homeassistant'),
        statusTopic:     env('DEV_STATS_HOMEASSISTANT_STATUS_TOPIC', 'homeassistant/status'),
    },
    mqtt:          {
        baseTopic: env('DEV_STATS_MQTT_BASE_TOPIC', 'dev-stats'),
        clientId:  env('DEV_STATS_MQTT_CLIENT_ID', 'dev-stats-collector'),
        password:  env('DEV_STATS_MQTT_PASSWORD', ''),
        url:       env<string>('DEV_STATS_MQTT_URL'),
        username:  env('DEV_STATS_MQTT_USERNAME', ''),
    },
    npm:           {
        interval:        env('DEV_STATS_NPM_INTERVAL', 3600) * 1000,
        packages:        ListParser.parse(env('DEV_STATS_NPM_PACKAGES', '')),
        publishBranch:   env('DEV_STATS_NPM_PUBLISH_BRANCH', 'main'),
        publishWorkflow: env('DEV_STATS_NPM_PUBLISH_WORKFLOW', 'CI/CD'),
    },
    playStore:     {
        appNames: ListParser.parseMap(env('DEV_STATS_PLAY_STORE_APP_NAMES', '')),
        apps:     ListParser.parse(env('DEV_STATS_PLAY_STORE_APPS', '')),
        bucket:   env('DEV_STATS_PLAY_STORE_BUCKET', ''),
        interval: env('DEV_STATS_PLAY_STORE_INTERVAL', 21600) * 1000,
    },
    searchConsole: {
        enabled:    env('DEV_STATS_SEARCH_CONSOLE_ENABLED', true),
        interval:   env('DEV_STATS_SEARCH_CONSOLE_INTERVAL', 3600) * 1000,
        sites:      ListParser.parse(env('DEV_STATS_SEARCH_CONSOLE_SITES', '')),
        topQueries: env('DEV_STATS_SEARCH_CONSOLE_TOP_QUERIES', 5),
    },
    server:        {
        dataPath: env('DEV_STATS_DATA_PATH', './data'),
        host:     env('DEV_STATS_SERVER_HOST', '0.0.0.0'),
        logLevel: logLevel as LogLevelEnum,
        port:     env('DEV_STATS_SERVER_PORT', 40180),
    },
};

const appStoreValues = [config.appStore.issuerId, config.appStore.keyId, config.appStore.privateKey, config.appStore.vendorNumber];
if (appStoreValues.some((value) => value !== '') && appStoreValues.some((value) => value === '')) {
    console.error('Environment variables DEV_STATS_APP_STORE_ISSUER_ID, DEV_STATS_APP_STORE_KEY_ID, DEV_STATS_APP_STORE_PRIVATE_KEY and DEV_STATS_APP_STORE_VENDOR_NUMBER must be set together or all left empty.');
    process.exit(1);
}

if (config.playStore.bucket !== '' && config.google.serviceAccount === '') {
    console.error('Environment variable DEV_STATS_PLAY_STORE_BUCKET needs DEV_STATS_GOOGLE_SERVICE_ACCOUNT.');
    process.exit(1);
}

export default config;
