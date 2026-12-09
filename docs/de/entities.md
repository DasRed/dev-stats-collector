---
title: Entitäten
description: "Alle Sensoren, die dev-stats-collector in Home Assistant anlegt: Geräte, Entity-IDs, Attribute wie series und runs sowie Summen und Status je Datenquelle."
order: 40
slug: entitaeten
section: Home Assistant
---

Alle Entity-IDs beginnen mit `sensor.dev_stats_`. Die Zahlen „30 days“ in den Namen folgen `DEV_STATS_DAYS`.

## Geräte

| Gerät                     | Inhalt                                                   |
|---------------------------|----------------------------------------------------------|
| GitHub Actions            | Läufe, Erfolgsquote, Repos                               |
| `npm <paket>`             | ein Gerät je npm-Paket                                   |
| `<host>`                  | ein Gerät je Website, Google und Bing zusammen           |
| `<app> (App Store)`       | ein Gerät je App im App Store                            |
| `<app> (Google Play)`     | ein Gerät je App bei Google Play                         |
| Dev Stats                 | Summen über alle Pakete, Websites und Apps               |
| Dev Stats Collector       | Status je Datenquelle                                    |

## GitHub Actions

| Entity                         | Zustand                                   | Attribute                                         |
|--------------------------------|-------------------------------------------|---------------------------------------------------|
| `github_running`               | Anzahl laufender Läufe                    | `runs`                                            |
| `github_latest_runs`           | Zustand des neuesten Laufs                | `runs` (die letzten `DEV_STATS_GITHUB_LATEST_RUNS`) |
| `github_runs`                  | Läufe im Zeitraum                         | `series`, `series_success`, `series_failure`, `failed` |
| `github_success_rate`          | Erfolgsquote in Prozent                   |                                                   |
| `github_repositories`          | Anzahl beobachteter Repos                 | `repositories`                                    |

Jeder Eintrag in `runs` hat `repository`, `workflow`, `branch`, `title`, `commit`, `event`, `actor`, `run_number`, `state`, `started_at`, `updated_at`, `duration_seconds` und `url`. Bei laufenden Pipelines ist `duration_seconds` leer; die Laufzeit zählt das Dashboard selbst hoch, damit sich der Zustand nicht bei jeder Abfrage ändert.

## npm

Je Paket, mit dem Paketnamen als Slug (`esbuild-copy-plugin` → `esbuild_copy_plugin`):

| Entity                          | Zustand                                       | Attribute                       |
|---------------------------------|-----------------------------------------------|---------------------------------|
| `npm_<paket>_downloads`         | Downloads im Zeitraum                         | `series`, `last_date`           |
| `npm_<paket>_downloads_7d`      | Downloads der letzten 7 Tage                  |                                 |
| `npm_<paket>_downloads_day`     | Downloads am letzten Tag                      |                                 |
| `npm_<paket>_version`           | aktuelle Version                              |                                 |
| `npm_<paket>_published`         | Zeitpunkt der Veröffentlichung                |                                 |
| `npm_<paket>_publish`           | Zustand des letzten Publish-Laufs             | `repository`, `workflow`, `commit`, `url`, `started_at`, `updated_at` |

## Websites

Je Website, mit dem Host als Slug (`marco-starker.de` → `marco_starker_de`):

| Entity                                   | Zustand                     | Attribute                               |
|------------------------------------------|-----------------------------|-----------------------------------------|
| `website_<host>_google_clicks`           | Klicks im Zeitraum          | `series`, `top_queries`, `site`, `last_date` |
| `website_<host>_google_impressions`      | Impressionen im Zeitraum    | `series`, `last_date`                   |
| `website_<host>_google_ctr`              | CTR in Prozent              |                                         |
| `website_<host>_google_position`         | durchschnittliche Position  |                                         |
| `website_<host>_bing_clicks`             | Klicks im Zeitraum          | `series`, `top_queries`, `site`, `last_date` |
| `website_<host>_bing_impressions`        | Impressionen im Zeitraum    | `series`, `last_date`                   |
| `website_<host>_bing_ctr`                | CTR in Prozent              |                                         |

## Apps

| Entity                                   | Zustand                          | Attribute                   |
|------------------------------------------|----------------------------------|-----------------------------|
| `app_store_<apple-id>_downloads`         | Erst-Downloads im Zeitraum       | `series`, `bundle_id`, `last_date` |
| `app_store_<apple-id>_downloads_day`     | Erst-Downloads am letzten Tag    |                             |
| `app_store_<apple-id>_redownloads`       | Redownloads im Zeitraum          |                             |
| `app_store_<apple-id>_updates`           | Updates im Zeitraum              |                             |
| `app_store_<apple-id>_version`           | aktuelle Version                 |                             |
| `app_store_<apple-id>_rating`            | Durchschnitt der Bewertungen     | `rating_count`, `country`   |
| `play_store_<paket>_installs`            | Installationen im Zeitraum       | `series`, `package_name`, `last_date` |
| `play_store_<paket>_installs_day`        | Installationen am letzten Tag    |                             |
| `play_store_<paket>_uninstalls`          | Deinstallationen im Zeitraum     |                             |
| `play_store_<paket>_active_installs`     | aktive Installationen            |                             |
| `play_store_<paket>_rating`              | Durchschnitt der Bewertungen     |                             |

Ohne Bewertungen steht `rating` auf „Unbekannt“ statt auf 0.

## Summen

| Entity                        | Zustand                                      |
|-------------------------------|----------------------------------------------|
| `total_npm_downloads`         | Downloads aller Pakete im Zeitraum           |
| `total_website_clicks`        | Klicks aller Websites (Google und Bing)      |
| `total_website_impressions`   | Impressionen aller Websites                  |
| `total_app_downloads`         | Downloads aller Apps (App Store und Play)    |

Summen haben `series` (Summe je Tag) und `members` (die Entitäten, aus denen sie bestehen).

## Status der Quellen

`github_status`, `npm_status`, `search_console_status`, `bing_status`, `app_store_status` und `play_store_status` stehen auf `ok`, `error` oder `pending`. Die Attribute `last_success`, `last_error`, `last_attempt`, `duration_ms` und `entities` zeigen, wann die Quelle zuletzt lief und was schiefging.

## Diagramme

Mit `series` zeichnet [apexcharts-card](https://github.com/RomRider/apexcharts-card) den Verlauf direkt aus dem Attribut:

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
