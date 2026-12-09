# dev-stats-collector

Collects developer statistics and publishes them to Home Assistant via MQTT discovery:

- **GitHub Actions** – running workflow runs and the latest runs over all own repositories (new repositories included),
  runs per day and success rate
- **npm** – daily downloads, version, publish date and the state of the publish workflow per package
- **Google Search Console** and **Bing Webmaster Tools** – clicks, impressions, CTR, position and top queries per site
- **App Store** – downloads, redownloads, updates, rating and version per app (new apps included)
- **Google Play** – installs, uninstalls, active installs and rating per app (new apps included)

Every value with a history carries the attribute `series` (one value per day) for charts such as
[apexcharts-card](https://github.com/RomRider/apexcharts-card). Totals over all packages, sites and apps are published
as entities of the device "Dev Stats". Every source has a status entity in the device "Dev Stats Collector".

## Requirements

- Node.js 26 and npm 11 for local development
- an MQTT broker used by Home Assistant (MQTT integration with discovery)
- credentials of the sources you want to use, see [Environment variables](#environment-variables)

## Local development

```bash
npm ci
cp .env.example .env   # set DEV_STATS_MQTT_URL and at least one source
npm run dev            # tsx watch
npm test
npm run build          # tsc --noEmit && tsdown → dist/index.js (one bundle, no runtime dependencies)
```

Releases are created by semantic-release in CI (`DasRed/github-workflows`, `node-docker.yml`) from Conventional Commits.

## Entities

Entity ids start with `sensor.dev_stats_`, e.g.

| Entity                                         | Value                                              |
|------------------------------------------------|----------------------------------------------------|
| `sensor.dev_stats_github_running`              | active runs, attribute `runs`                      |
| `sensor.dev_stats_github_latest_runs`          | state of the newest run, attribute `runs`          |
| `sensor.dev_stats_github_runs`                 | runs in the period, `series`, `series_success`, `series_failure` |
| `sensor.dev_stats_npm_<package>_downloads`     | downloads in the period, `series`                  |
| `sensor.dev_stats_npm_<package>_publish`       | state of the last publish workflow run             |
| `sensor.dev_stats_website_<host>_google_clicks`| clicks in the period, `series`, `top_queries`      |
| `sensor.dev_stats_website_<host>_bing_clicks`  | clicks in the period, `series`, `top_queries`      |
| `sensor.dev_stats_app_store_<id>_downloads`    | first time downloads in the period, `series`       |
| `sensor.dev_stats_play_store_<package>_installs` | device installs in the period, `series`          |
| `sensor.dev_stats_total_<aggregate>`           | sum over all members, `series`                     |
| `sensor.dev_stats_<source>_status`             | `ok`, `error` or `pending`, `last_success`, `last_error` |

Entities of packages, sites or apps that are no longer configured are removed from Home Assistant automatically.

## Environment variables

All variables are documented in [.env.example](.env.example). A source is enabled as soon as its credentials are set:

| Source         | Variables                                                                                     |
|----------------|-----------------------------------------------------------------------------------------------|
| MQTT           | `DEV_STATS_MQTT_URL` (required), `DEV_STATS_MQTT_USERNAME`, `DEV_STATS_MQTT_PASSWORD`           |
| GitHub Actions | `DEV_STATS_GITHUB_TOKEN`                                                                      |
| npm            | `DEV_STATS_NPM_PACKAGES`                                                                      |
| Search Console | `DEV_STATS_GOOGLE_SERVICE_ACCOUNT` (base64)                                                   |
| Google Play    | `DEV_STATS_GOOGLE_SERVICE_ACCOUNT` (base64), `DEV_STATS_PLAY_STORE_BUCKET`                    |
| Bing           | `DEV_STATS_BING_API_KEY`                                                                      |
| App Store      | `DEV_STATS_APP_STORE_ISSUER_ID`, `DEV_STATS_APP_STORE_KEY_ID`, `DEV_STATS_APP_STORE_PRIVATE_KEY` (base64), `DEV_STATS_APP_STORE_VENDOR_NUMBER` |

Notes on the data:

- npm, App Store, Google Play and Search Console publish a day with a delay of one to three days; every period ends
  with the latest day that has data.
- App Store reports are daily Summary Sales Reports (Pacific Time). They are cached in the store, so only missing days
  are requested. Ratings come from the public iTunes lookup of one storefront.
- Bing aggregates query statistics weekly, the top queries are those of the latest week.
- GitHub is polled with conditional requests (ETag); unchanged answers do not count against the rate limit. While a
  run is active, its repository is polled every `DEV_STATS_GITHUB_ACTIVE_INTERVAL` seconds, new runs show up after at
  most `DEV_STATS_GITHUB_INTERVAL` seconds. Active runs carry `started_at` but no `duration_seconds`, so their state does
  not change on every poll; the dashboard counts the running time itself.

## Docker

```yaml
services:
  dev-stats-collector:
    image:          ghcr.io/dasred/dev-stats-collector:latest
    container_name: dev-stats-collector
    restart:        unless-stopped
    environment:
      DEV_STATS_MQTT_URL:      mqtt://mqtt.example.com
      DEV_STATS_MQTT_USERNAME: dev-stats-collector
      DEV_STATS_MQTT_PASSWORD: ${DEV_STATS_MQTT_PASSWORD}
      DEV_STATS_GITHUB_TOKEN:  ${DEV_STATS_GITHUB_TOKEN}
      DEV_STATS_NPM_PACKAGES:  esbuild-copy-plugin,js-bbcode-parser
    volumes:
      - /mnt/data/dev-stats-collector:/var/www/data
```

The image contains one bundle without `node_modules`, runs as user `node` and has a health check on `GET /health`
(200 while MQTT is connected). The volume keeps the cache across updates; without it the App Store reports of the
whole period are loaded again after every update. The folder on the host must be writable for uid 1000
(`mkdir -p /mnt/data/dev-stats-collector && chown 1000:1000 /mnt/data/dev-stats-collector`).

## License

[MIT](LICENSE)
