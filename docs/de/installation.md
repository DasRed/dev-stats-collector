---
title: Installation
description: "dev-stats-collector als Docker-Container starten: Compose-Beispiel, Volume für den Cache, Health-Check und was Home Assistant und der MQTT-Broker brauchen."
order: 10
slug: installation
section: Einstieg
---

## Voraussetzungen

- Home Assistant mit der MQTT-Integration und eingeschalteter Discovery (Standard)
- ein MQTT-Broker, den Home Assistant nutzt, am besten mit eigenem Benutzer für den Collector
- Docker auf einem Rechner, der den Broker und das Internet erreicht
- Zugangsdaten der Quellen, die du nutzen willst ([Datenquellen](sources.md))

## Docker Compose

Das Image liegt in der GitHub Container Registry: `ghcr.io/dasred/dev-stats-collector`.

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

Die Zugangsdaten gehören in eine `.env` neben der Compose-Datei, nicht ins Compose-File selbst. Alle Variablen stehen unter [Konfiguration](configuration.md).

```bash
docker compose up -d
docker compose logs -f dev-stats-collector
```

## Volume

Im Volume liegt der Cache: Berichte aus App Store Connect, die letzten GitHub-Läufe und die Liste der veröffentlichten Entitäten. Ohne Volume lädt der Collector nach jedem Update alle App-Store-Berichte des Zeitraums neu und kann alte Entitäten nicht mehr aufräumen.

Der Container läuft als Benutzer `node` (uid 1000), der Ordner auf dem Host muss für ihn beschreibbar sein:

```bash
mkdir -p /mnt/data/dev-stats-collector
chown 1000:1000 /mnt/data/dev-stats-collector
```

## Health-Check

Das Image enthält ein einziges Bundle ohne `node_modules` und einen Health-Check auf `GET /health` an Port `40180`. Er antwortet mit 200, solange die Verbindung zum Broker steht. Den Port musst du nicht freigeben, Docker prüft ihn im Container.

## In Home Assistant

Nach dem Start meldet der Collector alle Sensoren per Discovery an. Du findest sie unter **Einstellungen → Geräte & Dienste → MQTT**, die Entitäten beginnen mit `sensor.dev_stats_`. Startet Home Assistant neu, schickt der Collector Discovery und Zustände automatisch noch einmal.

> [!TIP]
> Ist der Collector gestoppt, stehen alle Sensoren auf „Nicht verfügbar“. So siehst du im Dashboard sofort, wenn er nicht läuft.
