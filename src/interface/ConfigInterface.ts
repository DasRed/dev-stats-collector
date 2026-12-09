import type LogLevelEnum from '@/enum/LogLevelEnum';

interface ConfigAppStoreInterface {
    apps: string[];
    interval: number;
    issuerId: string;
    keyId: string;
    privateKey: string;
    ratingCountry: string;
    reportVersion: string;
    vendorNumber: string;
}

interface ConfigBingInterface {
    apiKey: string;
    interval: number;
    sites: string[];
    topQueries: number;
}

interface ConfigGitHubInterface {
    activeInterval: number;
    fullScanInterval: number;
    hotRepositories: number;
    includeArchived: boolean;
    includeForks: boolean;
    includePrivate: boolean;
    interval: number;
    latestRuns: number;
    token: string;
}

interface ConfigGoogleInterface {
    /** Decoded JSON key of the service account, empty when not configured. */
    serviceAccount: string;
}

interface ConfigHomeAssistantInterface {
    discoveryPrefix: string;
    statusTopic: string;
}

interface ConfigMQTTInterface {
    baseTopic: string;
    clientId: string;
    password: string;
    url: string;
    username: string;
}

interface ConfigNPMInterface {
    interval: number;
    packages: string[];
    publishBranch: string;
    publishWorkflow: string;
}

interface ConfigPlayStoreInterface {
    appNames: Map<string, string>;
    apps: string[];
    bucket: string;
    interval: number;
}

interface ConfigSearchConsoleInterface {
    enabled: boolean;
    interval: number;
    sites: string[];
    topQueries: number;
}

interface ConfigServerInterface {
    dataPath: string;
    host: string;
    logLevel: LogLevelEnum;
    port: number;
}

export default interface ConfigInterface {
    appStore: ConfigAppStoreInterface;
    bing: ConfigBingInterface;
    /** Number of days shown in every series and summed up in the period values. */
    days: number;
    gitHub: ConfigGitHubInterface;
    google: ConfigGoogleInterface;
    homeAssistant: ConfigHomeAssistantInterface;
    mqtt: ConfigMQTTInterface;
    npm: ConfigNPMInterface;
    playStore: ConfigPlayStoreInterface;
    searchConsole: ConfigSearchConsoleInterface;
    server: ConfigServerInterface;
}
