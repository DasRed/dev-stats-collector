---
title: Dashboard
description: "Ready-made Home Assistant dashboard for dev-stats-collector: add its own cards for pipelines, npm, websites and apps, import the YAML and adapt it."
order: 50
slug: dashboard
section: Home Assistant
---

The repository contains the dashboard that runs on an 8-inch tablet in portrait mode next to my desk. It consists of two files in the folder [homeassistant](https://github.com/DasRed/dev-stats-collector/tree/main/homeassistant):

- [dev-stats-cards.js](https://github.com/DasRed/dev-stats-collector/blob/main/homeassistant/dev-stats-cards.js) – custom cards that show the sensors of the collector
- [dashboard.yaml](https://github.com/DasRed/dev-stats-collector/blob/main/homeassistant/dashboard.yaml) – the dashboard with four views

![Overview of the dashboard with source status, the latest pipelines, four key figures and runs per day](../assets/dashboard.webp)

## Views

| View      | Content                                                                                         |
|-----------|-------------------------------------------------------------------------------------------------|
| Übersicht | state of the sources, the latest pipelines with a live running time, four key figures with history, runs per day |
| npm       | version, publish state and downloads per package, below it downloads per day stacked           |
| Websites  | clicks, impressions, CTR, position and top query from Google and Bing per website, below it impressions and clicks per day |
| Apps      | downloads, redownloads, rating and version per app, below it downloads per day                  |

The layout is built for 800 × 1280 pixels in portrait mode and rearranges itself in landscape. The texts in the cards are German.

## Requirements

These cards from the Marketplace (up to 2026.10: HACS):

| Card                                                           | used for                                   |
|----------------------------------------------------------------|--------------------------------------------|
| [button-card](https://github.com/custom-cards/button-card)     | navigation at the top                      |
| [apexcharts-card](https://github.com/RomRider/apexcharts-card) | charts                                     |
| [layout-card](https://github.com/thomasloven/lovelace-layout-card) | grid with its own layout for portrait mode |
| [card-mod](https://github.com/thomasloven/lovelace-card-mod)   | height of the charts                       |

[kiosk-mode](https://github.com/NemesisRE/kiosk-mode) and the theme "Frosted Glass Dark" from [Frosted Glass](https://github.com/wessamlauf/homeassistant-frosted-glass-themes) are optional.

## Add the cards

1. Copy `dev-stats-cards.js` to `/config/www/`.
2. Under **Settings → Dashboards → ⋮ → Resources**, add a resource: URL `/local/dev-stats-cards.js`, type **JavaScript module**.
3. Reload the page (on tablets, do a hard reload once).

> [!TIP]
> After updating the file, append a version to the URL, e.g. `/local/dev-stats-cards.js?v=2`. Otherwise the browser keeps serving the old copy from its cache for a long time.

## Import the dashboard

1. Under **Settings → Dashboards**, create a new dashboard, e.g. with the path `walldisplay-actions`.
2. Open the dashboard, **Edit → ⋮ → Raw configuration editor**.
3. Paste the content of `dashboard.yaml` and save.

Then adapt three places:

- **Charts on npm and Apps:** they contain one series per package or app with a fixed entity, e.g. `sensor.dev_stats_npm_esbuild_copy_plugin_downloads` or `sensor.dev_stats_app_store_1080981061_downloads`. Put in your own. The lists and key figures, on the other hand, find new packages, websites and apps on their own.
- **Navigation:** the paths start with `/walldisplay-actions/`. If your dashboard has another path, replace that part everywhere.
- **kiosk_mode:** the block hides header and sidebar for users with "walldisplay" in their name while `input_boolean.walldisplay_kiosk` is on. Without kiosk-mode or with your own logic, delete or change it.

## Custom cards

You can also put the cards into other dashboards one by one. They find their entities themselves through the prefix `sensor.dev_stats_`.

| Card                           | Content                                                      | Options                                     |
|--------------------------------|--------------------------------------------------------------|---------------------------------------------|
| `custom:dev-stats-runs-card`   | running and latest GitHub Actions runs, the duration ticks live | `max` (number of runs, default 6)        |
| `custom:dev-stats-status-card` | state of every source                                        | `columns` (default 2), `flat` (without card frame) |
| `custom:dev-stats-kpi-card`    | one key figure with history                                  | `kind`: `github`, `npm`, `web` or `apps`    |
| `custom:dev-stats-npm-card`    | all npm packages with version, publish state and downloads   |                                             |
| `custom:dev-stats-sites-card`  | all websites with Google and Bing figures                    |                                             |
| `custom:dev-stats-apps-card`   | all apps from the App Store and Google Play                  |                                             |

Every card also takes `navigate` with a path it switches to when tapped.

```yaml
type: custom:dev-stats-kpi-card
kind: npm
navigate: /walldisplay-actions/npm
```
