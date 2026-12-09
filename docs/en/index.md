---
title: Overview
description: "dev-stats-collector gathers npm downloads, GitHub Actions runs, Search Console, Bing and app store figures and reports them to Home Assistant via MQTT."
order: 0
section: Getting started
---

## What is dev-stats-collector?

dev-stats-collector is a small Node.js service that runs as a Docker container. It regularly fetches figures about your own projects and reports them to Home Assistant via MQTT discovery. They show up there as ordinary sensors – for dashboards, automations or a wall display next to your desk.

![Dashboard with pipelines, key figures and pipeline runs per day on a tablet in portrait mode](../assets/dashboard.webp)

## Data sources

| Source                    | What you get                                                                                     |
|---------------------------|--------------------------------------------------------------------------------------------------|
| GitHub Actions            | running workflows, the latest runs across all your repositories (new ones included), runs per day, success rate |
| npm                       | downloads per day, version, publish date and state of the publish workflow per package          |
| Google Search Console     | clicks, impressions, CTR, position and top queries per website                                  |
| Bing Webmaster Tools      | clicks, impressions, CTR and top queries per website                                            |
| App Store Connect         | downloads, redownloads, updates, rating and version per app (new apps included)                 |
| Google Play               | installs, uninstalls, active installs and rating per app (new apps included)                    |

Every source is optional. It runs as soon as its credentials are set; everything else stays off.

## How it works

- Every source runs at its own pace: GitHub every few seconds, npm and the search engines hourly, the stores every six hours.
- Values with a history carry the attribute `series` with one value per day. Cards such as [apexcharts-card](https://github.com/RomRider/apexcharts-card) draw charts from it directly, without recorder history.
- Every package, website and app gets its own device in Home Assistant. Totals across all of them live in the device "Dev Stats", the state of every source in the device "Dev Stats Collector".
- When a package, website or app leaves the configuration, its entities disappear on their own.
- GitHub is polled with ETags; unchanged answers do not count against the rate limit. While a pipeline is running, the collector checks it every five seconds.

## What is included?

- the container ([Installation](installation.md))
- the environment variables ([Configuration](configuration.md)) and the credentials of the sources ([Data sources](sources.md))
- an overview of all sensors ([Entities](entities.md))
- a ready-made dashboard with its own cards in the repository ([Dashboard](dashboard.md))

## Status

Active. The collector has been running at my place since December 2026 and feeds a wall display with my pipelines, npm packages, websites and apps.
