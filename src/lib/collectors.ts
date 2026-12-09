import config from '@/config';
import logger from '@/lib/logger';
import store from '@/lib/store';
import AppStoreConnectAuth from '@/service/auth/AppStoreConnectAuth';
import GoogleServiceAccountAuth from '@/service/auth/GoogleServiceAccountAuth';
import type Collector from '@/service/collector/Collector';
import CollectorAppStore from '@/service/collector/CollectorAppStore';
import CollectorBing from '@/service/collector/CollectorBing';
import CollectorGitHub from '@/service/collector/CollectorGitHub';
import CollectorNPM from '@/service/collector/CollectorNPM';
import CollectorPlayStore from '@/service/collector/CollectorPlayStore';
import CollectorSearchConsole from '@/service/collector/CollectorSearchConsole';
import AppStoreConnectAPIClient from '@/service/http/AppStoreConnectAPIClient';
import BingAPIClient from '@/service/http/BingAPIClient';
import GitHubAPIClient from '@/service/http/GitHubAPIClient';
import GoogleCloudStorageAPIClient from '@/service/http/GoogleCloudStorageAPIClient';
import ITunesLookupAPIClient from '@/service/http/ITunesLookupAPIClient';
import NPMAPIClient from '@/service/http/NPMAPIClient';
import SearchConsoleAPIClient from '@/service/http/SearchConsoleAPIClient';

// a source is enabled as soon as its credentials (or package list) are set
const collectors: Collector[] = [];
const gitHubClient            = config.gitHub.token === '' ? null : new GitHubAPIClient(config.gitHub.token);
const googleAuth              = config.google.serviceAccount === '' ? null : new GoogleServiceAccountAuth(config.google.serviceAccount);

if (gitHubClient !== null) {
    collectors.push(new CollectorGitHub({
        activeInterval:   config.gitHub.activeInterval,
        client:           gitHubClient,
        days:             config.days,
        fullScanInterval: config.gitHub.fullScanInterval,
        hotRepositories:  config.gitHub.hotRepositories,
        includeArchived:  config.gitHub.includeArchived,
        includeForks:     config.gitHub.includeForks,
        includePrivate:   config.gitHub.includePrivate,
        interval:         config.gitHub.interval,
        latestRuns:       config.gitHub.latestRuns,
        logger:           logger.child('github'),
        store,
    }));
}

if (config.npm.packages.length > 0) {
    collectors.push(new CollectorNPM({
        client:          new NPMAPIClient(),
        days:            config.days,
        gitHubClient,
        interval:        config.npm.interval,
        logger:          logger.child('npm'),
        packages:        config.npm.packages,
        publishBranch:   config.npm.publishBranch,
        publishWorkflow: config.npm.publishWorkflow,
    }));
}

if (googleAuth !== null && config.searchConsole.enabled) {
    collectors.push(new CollectorSearchConsole({
        client:     new SearchConsoleAPIClient(googleAuth),
        days:       config.days,
        interval:   config.searchConsole.interval,
        logger:     logger.child('search_console'),
        sites:      config.searchConsole.sites,
        topQueries: config.searchConsole.topQueries,
    }));
}

if (config.bing.apiKey !== '') {
    collectors.push(new CollectorBing({
        client:     new BingAPIClient(config.bing.apiKey),
        days:       config.days,
        interval:   config.bing.interval,
        logger:     logger.child('bing'),
        sites:      config.bing.sites,
        topQueries: config.bing.topQueries,
    }));
}

if (config.appStore.keyId !== '') {
    const auth = new AppStoreConnectAuth({issuerId: config.appStore.issuerId, keyId: config.appStore.keyId, privateKey: config.appStore.privateKey});

    collectors.push(new CollectorAppStore({
        apps:          config.appStore.apps,
        client:        new AppStoreConnectAPIClient(auth),
        days:          config.days,
        interval:      config.appStore.interval,
        logger:        logger.child('app_store'),
        lookupClient:  new ITunesLookupAPIClient(),
        ratingCountry: config.appStore.ratingCountry,
        reportVersion: config.appStore.reportVersion,
        store,
        vendorNumber:  config.appStore.vendorNumber,
    }));
}

if (googleAuth !== null && config.playStore.bucket !== '') {
    collectors.push(new CollectorPlayStore({
        appNames: config.playStore.appNames,
        apps:     config.playStore.apps,
        bucket:   config.playStore.bucket,
        client:   new GoogleCloudStorageAPIClient(googleAuth),
        days:     config.days,
        interval: config.playStore.interval,
        logger:   logger.child('play_store'),
    }));
}

export default collectors;
