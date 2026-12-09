---
title: Entities
description: "All sensors dev-stats-collector creates in Home Assistant: devices, entity ids, attributes such as series and runs, plus totals and a status per data source."
order: 40
slug: entities
section: Home Assistant
---

All entity ids start with `sensor.dev_stats_`. The "30 days" in the names follows `DEV_STATS_DAYS`.

## Devices

| Device                    | Content                                                  |
|---------------------------|----------------------------------------------------------|
| GitHub Actions            | runs, success rate, repositories                         |
| `npm <package>`           | one device per npm package                               |
| `<host>`                  | one device per website, Google and Bing together         |
| `<app> (App Store)`       | one device per app in the App Store                      |
| `<app> (Google Play)`     | one device per app on Google Play                        |
| Dev Stats                 | totals across all packages, websites and apps            |
| Dev Stats Collector       | status per data source                                   |

## GitHub Actions

| Entity                         | State                                     | Attributes                                        |
|--------------------------------|-------------------------------------------|---------------------------------------------------|
| `github_running`               | number of running runs                    | `runs`                                            |
| `github_latest_runs`           | state of the newest run                   | `runs` (the latest `DEV_STATS_GITHUB_LATEST_RUNS`) |
| `github_runs`                  | runs in the period                        | `series`, `series_success`, `series_failure`, `failed` |
| `github_success_rate`          | success rate in percent                   |                                                   |
| `github_repositories`          | number of watched repositories            | `repositories`                                    |

Every entry in `runs` has `repository`, `workflow`, `branch`, `title`, `commit`, `event`, `actor`, `run_number`, `state`, `started_at`, `updated_at`, `duration_seconds` and `url`. For running pipelines `duration_seconds` is empty; the dashboard counts the running time itself, so the state does not change on every poll.

## npm

Per package, with the package name as slug (`esbuild-copy-plugin` → `esbuild_copy_plugin`):

| Entity                          | State                                         | Attributes                      |
|---------------------------------|-----------------------------------------------|---------------------------------|
| `npm_<package>_downloads`       | downloads in the period                       | `series`, `last_date`           |
| `npm_<package>_downloads_7d`    | downloads of the last 7 days                  |                                 |
| `npm_<package>_downloads_day`   | downloads on the latest day                   |                                 |
| `npm_<package>_version`         | current version                               |                                 |
| `npm_<package>_published`       | time of publication                           |                                 |
| `npm_<package>_publish`         | state of the latest publish run               | `repository`, `workflow`, `commit`, `url`, `started_at`, `updated_at` |

## Websites

Per website, with the host as slug (`marco-starker.de` → `marco_starker_de`):

| Entity                                   | State                       | Attributes                              |
|------------------------------------------|-----------------------------|-----------------------------------------|
| `website_<host>_google_clicks`           | clicks in the period        | `series`, `top_queries`, `site`, `last_date` |
| `website_<host>_google_impressions`      | impressions in the period   | `series`, `last_date`                   |
| `website_<host>_google_ctr`              | CTR in percent              |                                         |
| `website_<host>_google_position`         | average position            |                                         |
| `website_<host>_bing_clicks`             | clicks in the period        | `series`, `top_queries`, `site`, `last_date` |
| `website_<host>_bing_impressions`        | impressions in the period   | `series`, `last_date`                   |
| `website_<host>_bing_ctr`                | CTR in percent              |                                         |

## Apps

| Entity                                   | State                            | Attributes                  |
|------------------------------------------|----------------------------------|-----------------------------|
| `app_store_<apple-id>_downloads`         | first-time downloads in the period | `series`, `bundle_id`, `last_date` |
| `app_store_<apple-id>_downloads_day`     | first-time downloads on the latest day |                       |
| `app_store_<apple-id>_redownloads`       | redownloads in the period        |                             |
| `app_store_<apple-id>_updates`           | updates in the period            |                             |
| `app_store_<apple-id>_version`           | current version                  |                             |
| `app_store_<apple-id>_rating`            | average rating                   | `rating_count`, `country`   |
| `play_store_<package>_installs`          | installs in the period           | `series`, `package_name`, `last_date` |
| `play_store_<package>_installs_day`      | installs on the latest day       |                             |
| `play_store_<package>_uninstalls`        | uninstalls in the period         |                             |
| `play_store_<package>_active_installs`   | active installs                  |                             |
| `play_store_<package>_rating`            | average rating                   |                             |

Without ratings, `rating` is "Unknown" instead of 0.

## Totals

| Entity                        | State                                        |
|-------------------------------|----------------------------------------------|
| `total_npm_downloads`         | downloads of all packages in the period      |
| `total_website_clicks`        | clicks of all websites (Google and Bing)     |
| `total_website_impressions`   | impressions of all websites                  |
| `total_app_downloads`         | downloads of all apps (App Store and Play)   |

Totals carry `series` (sum per day) and `members` (the entities they are made of).

## Status of the sources

`github_status`, `npm_status`, `search_console_status`, `bing_status`, `app_store_status` and `play_store_status` are `ok`, `error` or `pending`. The attributes `last_success`, `last_error`, `last_attempt`, `duration_ms` and `entities` show when the source last ran and what went wrong.

## Charts

With `series`, [apexcharts-card](https://github.com/RomRider/apexcharts-card) draws the history straight from the attribute:

```yaml
type: custom:apexcharts-card
graph_span: 30d
span:
  end: day
series:
  - entity: sensor.dev_stats_total_npm_downloads
    type: column
    data_generator: |
      return (entity.attributes.series || []).map((p) => [new Date(p.date + 'T12:00:00').getTime(), p.value]);
```
