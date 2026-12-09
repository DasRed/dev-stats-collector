---
title: Configuration
description: "All environment variables of dev-stats-collector with their defaults: MQTT, period, intervals and the credentials for GitHub, npm, Google, Bing and Apple."
order: 20
slug: configuration
section: Setup
---

The collector is configured through environment variables only. A source is on as soon as its credentials are set (for npm the package list). A commented template lives in the repository: [.env.example](https://github.com/DasRed/dev-stats-collector/blob/main/.env.example).

> [!IMPORTANT]
> Multi-line secrets – the JSON of the Google service account and Apple's `.p8` key – are passed base64 encoded on a single line.

```bash
base64 -i service-account.json | tr -d '\n'   # macOS
base64 -w0 service-account.json               # Linux
```

## MQTT and Home Assistant

| Name                                       | Default                | Description                                                          |
|--------------------------------------------|------------------------|----------------------------------------------------------------------|
| `DEV_STATS_MQTT_URL`                       |                        | URL of the broker, required, e.g. `mqtt://mqtt.example.com:1883`     |
| `DEV_STATS_MQTT_USERNAME`                  |                        | MQTT user                                                            |
| `DEV_STATS_MQTT_PASSWORD`                  |                        | password of the MQTT user                                            |
| `DEV_STATS_MQTT_CLIENT_ID`                 | `dev-stats-collector`  | client id, must be unique on the broker                              |
| `DEV_STATS_MQTT_BASE_TOPIC`                | `dev-stats`            | base topic for states and availability                               |
| `DEV_STATS_HOMEASSISTANT_DISCOVERY_PREFIX` | `homeassistant`        | discovery prefix of Home Assistant                                   |
| `DEV_STATS_HOMEASSISTANT_STATUS_TOPIC`     | `homeassistant/status` | birth topic; on `online` the collector sends everything again        |

## General

| Name                    | Default                          | Description                                                     |
|-------------------------|----------------------------------|-----------------------------------------------------------------|
| `DEV_STATS_DAYS`        | `30`                             | days of every series and of the totals (downloads, clicks, runs …) |
| `DEV_STATS_LOG_LEVEL`   | `info`                           | `debug`, `info`, `warn` or `error`                              |
| `DEV_STATS_DATA_PATH`   | `./data` (`/var/www/data` in the image) | folder of the cache, mount it as a volume                |
| `DEV_STATS_SERVER_HOST` | `0.0.0.0`                        | address of the health endpoint                                  |
| `DEV_STATS_SERVER_PORT` | `40180`                          | port of the health endpoint `GET /health`                       |

## GitHub Actions

| Name                                   | Default | Description                                                                    |
|----------------------------------------|---------|--------------------------------------------------------------------------------|
| `DEV_STATS_GITHUB_TOKEN`               |         | fine-grained token, enables GitHub and the publish state of the npm packages   |
| `DEV_STATS_GITHUB_INTERVAL`            | `10`    | seconds between two polls of the recently pushed repositories – the delay until a new run shows up |
| `DEV_STATS_GITHUB_ACTIVE_INTERVAL`     | `5`     | seconds between two polls of repositories with a running pipeline              |
| `DEV_STATS_GITHUB_FULL_SCAN_INTERVAL`  | `300`   | seconds between two scans of all repositories (new repositories, scheduled runs) |
| `DEV_STATS_GITHUB_HOT_REPOSITORIES`    | `10`    | number of most recently pushed repositories included in every poll             |
| `DEV_STATS_GITHUB_LATEST_RUNS`         | `5`     | number of runs in the attribute `runs` of "Latest runs"                        |
| `DEV_STATS_GITHUB_INCLUDE_PRIVATE`     | `true`  | include private repositories                                                   |
| `DEV_STATS_GITHUB_INCLUDE_ARCHIVED`    | `false` | include archived repositories                                                  |
| `DEV_STATS_GITHUB_INCLUDE_FORKS`       | `false` | include forks                                                                  |

## npm

| Name                             | Default | Description                                                                |
|----------------------------------|---------|----------------------------------------------------------------------------|
| `DEV_STATS_NPM_PACKAGES`         |         | packages, comma separated; enables npm                                     |
| `DEV_STATS_NPM_INTERVAL`         | `3600`  | seconds between two runs                                                   |
| `DEV_STATS_NPM_PUBLISH_WORKFLOW` | `CI/CD` | name of the workflow that publishes the packages (needs the GitHub token)  |
| `DEV_STATS_NPM_PUBLISH_BRANCH`   | `main`  | branch of that workflow                                                    |

## Google Search Console

| Name                                    | Default | Description                                                            |
|-----------------------------------------|---------|------------------------------------------------------------------------|
| `DEV_STATS_GOOGLE_SERVICE_ACCOUNT`      |         | JSON key of a service account, base64; also used for Google Play       |
| `DEV_STATS_SEARCH_CONSOLE_ENABLED`      | `true`  | Search Console on or off (only active with a service account)          |
| `DEV_STATS_SEARCH_CONSOLE_SITES`        |         | properties as in Search Console, comma separated; empty for all        |
| `DEV_STATS_SEARCH_CONSOLE_INTERVAL`     | `3600`  | seconds between two runs                                               |
| `DEV_STATS_SEARCH_CONSOLE_TOP_QUERIES`  | `5`     | number of top queries per website                                      |

## Google Play

| Name                              | Default | Description                                                            |
|-----------------------------------|---------|------------------------------------------------------------------------|
| `DEV_STATS_PLAY_STORE_BUCKET`     |         | Cloud Storage bucket of the Play Console reports; enables Google Play  |
| `DEV_STATS_PLAY_STORE_APPS`       |         | package names, comma separated; empty for every app in the bucket      |
| `DEV_STATS_PLAY_STORE_APP_NAMES`  |         | display names as `package=Name`, comma separated                       |
| `DEV_STATS_PLAY_STORE_INTERVAL`   | `21600` | seconds between two runs                                               |

## Bing Webmaster Tools

| Name                         | Default | Description                                                  |
|------------------------------|---------|--------------------------------------------------------------|
| `DEV_STATS_BING_API_KEY`     |         | API key; enables Bing                                        |
| `DEV_STATS_BING_SITES`       |         | site URLs as in Bing, comma separated; empty for all         |
| `DEV_STATS_BING_INTERVAL`    | `3600`  | seconds between two runs                                     |
| `DEV_STATS_BING_TOP_QUERIES` | `5`     | number of top queries per website                            |

## App Store Connect

All four credential values together enable the App Store.

| Name                                 | Default | Description                                               |
|--------------------------------------|---------|-----------------------------------------------------------|
| `DEV_STATS_APP_STORE_ISSUER_ID`      |         | issuer id of the API key                                  |
| `DEV_STATS_APP_STORE_KEY_ID`         |         | key id of the API key                                     |
| `DEV_STATS_APP_STORE_PRIVATE_KEY`    |         | content of the `.p8` file, base64                         |
| `DEV_STATS_APP_STORE_VENDOR_NUMBER`  |         | vendor number from "Payments and Financial Reports"       |
| `DEV_STATS_APP_STORE_APPS`           |         | Apple IDs of the apps, comma separated; empty for all     |
| `DEV_STATS_APP_STORE_RATING_COUNTRY` | `de`    | storefront of the rating (iTunes lookup)                  |
| `DEV_STATS_APP_STORE_REPORT_VERSION` | `1_0`   | version of the Summary Sales Report                       |
| `DEV_STATS_APP_STORE_INTERVAL`       | `21600` | seconds between two runs                                  |
