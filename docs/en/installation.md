---
title: Installation
description: "Run dev-stats-collector as a Docker container: Compose example, volume for the cache, health check and what Home Assistant and the MQTT broker need."
order: 10
slug: installation
section: Getting started
---

## Requirements

- Home Assistant with the MQTT integration and discovery enabled (the default)
- an MQTT broker used by Home Assistant, ideally with a dedicated user for the collector
- Docker on a machine that reaches the broker and the internet
- credentials of the sources you want to use ([Data sources](sources.md))

## Docker Compose

The image lives in the GitHub Container Registry: `ghcr.io/dasred/dev-stats-collector`.

```yaml
services:
  dev-stats-collector:
    image:          ghcr.io/dasred/dev-stats-collector:latest
    container_name: dev-stats-collector
    restart:        unless-stopped
    environment:
      DEV_STATS_MQTT_URL:      mqtt://mqtt.example.com:1883
      DEV_STATS_MQTT_USERNAME: dev-stats-collector
      DEV_STATS_MQTT_PASSWORD: ${DEV_STATS_MQTT_PASSWORD}
      DEV_STATS_GITHUB_TOKEN:  ${DEV_STATS_GITHUB_TOKEN}
      DEV_STATS_NPM_PACKAGES:  esbuild-copy-plugin,js-bbcode-parser
    volumes:
      - /mnt/data/dev-stats-collector:/var/www/data
```

Credentials belong in a `.env` file next to the Compose file, not in the Compose file itself. All variables are listed under [Configuration](configuration.md).

```bash
docker compose up -d
docker compose logs -f dev-stats-collector
```

## Volume

The volume holds the cache: App Store Connect reports, the latest GitHub runs and the list of published entities. Without it, the collector loads all App Store reports of the period again after every update and can no longer clean up old entities.

The container runs as user `node` (uid 1000), so the folder on the host must be writable for it:

```bash
mkdir -p /mnt/data/dev-stats-collector
chown 1000:1000 /mnt/data/dev-stats-collector
```

## Health check

The image contains a single bundle without `node_modules` and a health check on `GET /health` at port `40180`. It answers 200 as long as the connection to the broker is up. You do not need to publish the port, Docker checks it inside the container.

## In Home Assistant

After the start, the collector announces all sensors via discovery. You find them under **Settings → Devices & services → MQTT**; the entities start with `sensor.dev_stats_`. When Home Assistant restarts, the collector sends discovery and states again on its own.

> [!TIP]
> While the collector is stopped, all sensors are "Unavailable". That way the dashboard shows right away when it is not running.
