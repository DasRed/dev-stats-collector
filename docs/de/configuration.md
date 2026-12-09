---
title: Konfiguration
description: "Alle Umgebungsvariablen von dev-stats-collector mit Standardwerten: MQTT, Zeitraum, Intervalle und die Zugangsdaten für GitHub, npm, Google, Bing und Apple."
order: 20
slug: konfiguration
section: Einrichtung
---

Der Collector wird nur über Umgebungsvariablen konfiguriert. Eine Quelle ist an, sobald ihre Zugangsdaten gesetzt sind (bei npm die Paketliste). Eine kommentierte Vorlage liegt im Repo: [.env.example](https://github.com/DasRed/dev-stats-collector/blob/main/.env.example).

> [!IMPORTANT]
> Mehrzeilige Geheimnisse – das JSON des Google-Dienstkontos und der `.p8`-Schlüssel von Apple – übergibst du base64-kodiert in einer Zeile.

```bash
base64 -i service-account.json | tr -d '\n'   # macOS
base64 -w0 service-account.json               # Linux
```

## MQTT und Home Assistant

| Name                                       | Standard               | Beschreibung                                                              |
|--------------------------------------------|------------------------|---------------------------------------------------------------------------|
| `DEV_STATS_MQTT_URL`                       |                        | URL des Brokers, Pflicht, z. B. `mqtt://mqtt.example.com:1883`            |
| `DEV_STATS_MQTT_USERNAME`                  |                        | MQTT-Benutzer                                                             |
| `DEV_STATS_MQTT_PASSWORD`                  |                        | Passwort des MQTT-Benutzers                                               |
| `DEV_STATS_MQTT_CLIENT_ID`                 | `dev-stats-collector`  | Client-ID, muss am Broker eindeutig sein                                  |
| `DEV_STATS_MQTT_BASE_TOPIC`                | `dev-stats`            | Basis-Topic für Zustände und Verfügbarkeit                                |
| `DEV_STATS_HOMEASSISTANT_DISCOVERY_PREFIX` | `homeassistant`        | Discovery-Präfix von Home Assistant                                       |
| `DEV_STATS_HOMEASSISTANT_STATUS_TOPIC`     | `homeassistant/status` | Birth-Topic; bei `online` schickt der Collector alles neu                 |

## Allgemein

| Name                    | Standard                         | Beschreibung                                                          |
|-------------------------|----------------------------------|-----------------------------------------------------------------------|
| `DEV_STATS_DAYS`        | `30`                             | Tage jeder Zeitreihe und der Summen (Downloads, Klicks, Läufe …)      |
| `DEV_STATS_LOG_LEVEL`   | `info`                           | `debug`, `info`, `warn` oder `error`                                  |
| `DEV_STATS_DATA_PATH`   | `./data` (`/var/www/data` im Image) | Ordner für den Cache, als Volume einbinden                        |
| `DEV_STATS_SERVER_HOST` | `0.0.0.0`                        | Adresse des Health-Endpunkts                                          |
| `DEV_STATS_SERVER_PORT` | `40180`                          | Port des Health-Endpunkts `GET /health`                               |

## GitHub Actions

| Name                                   | Standard | Beschreibung                                                                      |
|----------------------------------------|----------|-----------------------------------------------------------------------------------|
| `DEV_STATS_GITHUB_TOKEN`               |          | Fine-grained Token, schaltet GitHub und den Publish-Status der npm-Pakete ein     |
| `DEV_STATS_GITHUB_INTERVAL`            | `10`     | Sekunden zwischen zwei Abfragen der zuletzt gepushten Repos – so lange dauert es, bis ein neuer Lauf erscheint |
| `DEV_STATS_GITHUB_ACTIVE_INTERVAL`     | `5`      | Sekunden zwischen zwei Abfragen von Repos mit laufender Pipeline                  |
| `DEV_STATS_GITHUB_FULL_SCAN_INTERVAL`  | `300`    | Sekunden zwischen zwei Durchläufen über alle Repos (neue Repos, geplante Läufe)   |
| `DEV_STATS_GITHUB_HOT_REPOSITORIES`    | `10`     | Anzahl der zuletzt gepushten Repos, die bei jeder Abfrage dabei sind              |
| `DEV_STATS_GITHUB_LATEST_RUNS`         | `5`      | Anzahl der Läufe im Attribut `runs` von „Latest runs“                             |
| `DEV_STATS_GITHUB_INCLUDE_PRIVATE`     | `true`   | private Repos mitzählen                                                           |
| `DEV_STATS_GITHUB_INCLUDE_ARCHIVED`    | `false`  | archivierte Repos mitzählen                                                       |
| `DEV_STATS_GITHUB_INCLUDE_FORKS`       | `false`  | Forks mitzählen                                                                   |

## npm

| Name                             | Standard | Beschreibung                                                                 |
|----------------------------------|----------|------------------------------------------------------------------------------|
| `DEV_STATS_NPM_PACKAGES`         |          | Pakete, durch Komma getrennt; schaltet npm ein                               |
| `DEV_STATS_NPM_INTERVAL`         | `3600`   | Sekunden zwischen zwei Durchläufen                                           |
| `DEV_STATS_NPM_PUBLISH_WORKFLOW` | `CI/CD`  | Name des Workflows, der die Pakete veröffentlicht (braucht das GitHub-Token) |
| `DEV_STATS_NPM_PUBLISH_BRANCH`   | `main`   | Branch dieses Workflows                                                      |

## Google Search Console

| Name                                    | Standard | Beschreibung                                                                 |
|-----------------------------------------|----------|------------------------------------------------------------------------------|
| `DEV_STATS_GOOGLE_SERVICE_ACCOUNT`      |          | JSON-Schlüssel eines Dienstkontos, base64; gilt auch für Google Play         |
| `DEV_STATS_SEARCH_CONSOLE_ENABLED`      | `true`   | Search Console an oder aus (nur mit Dienstkonto aktiv)                       |
| `DEV_STATS_SEARCH_CONSOLE_SITES`        |          | Properties wie in der Search Console, durch Komma getrennt; leer für alle    |
| `DEV_STATS_SEARCH_CONSOLE_INTERVAL`     | `3600`   | Sekunden zwischen zwei Durchläufen                                           |
| `DEV_STATS_SEARCH_CONSOLE_TOP_QUERIES`  | `5`      | Anzahl der Top-Suchanfragen je Website                                       |

## Google Play

| Name                              | Standard | Beschreibung                                                                  |
|-----------------------------------|----------|-------------------------------------------------------------------------------|
| `DEV_STATS_PLAY_STORE_BUCKET`     |          | Cloud-Storage-Bucket der Play-Console-Berichte; schaltet Google Play ein       |
| `DEV_STATS_PLAY_STORE_APPS`       |          | Paketnamen, durch Komma getrennt; leer für alle Apps im Bucket                 |
| `DEV_STATS_PLAY_STORE_APP_NAMES`  |          | Anzeigenamen als `paket=Name`, durch Komma getrennt                            |
| `DEV_STATS_PLAY_STORE_INTERVAL`   | `21600`  | Sekunden zwischen zwei Durchläufen                                            |

## Bing Webmaster Tools

| Name                         | Standard | Beschreibung                                                          |
|------------------------------|----------|-----------------------------------------------------------------------|
| `DEV_STATS_BING_API_KEY`     |          | API-Schlüssel; schaltet Bing ein                                      |
| `DEV_STATS_BING_SITES`       |          | Website-URLs wie in Bing, durch Komma getrennt; leer für alle         |
| `DEV_STATS_BING_INTERVAL`    | `3600`   | Sekunden zwischen zwei Durchläufen                                    |
| `DEV_STATS_BING_TOP_QUERIES` | `5`      | Anzahl der Top-Suchanfragen je Website                                |

## App Store Connect

Alle vier Zugangswerte zusammen schalten den App Store ein.

| Name                                 | Standard | Beschreibung                                                     |
|--------------------------------------|----------|------------------------------------------------------------------|
| `DEV_STATS_APP_STORE_ISSUER_ID`      |          | Issuer-ID des API-Schlüssels                                     |
| `DEV_STATS_APP_STORE_KEY_ID`         |          | Key-ID des API-Schlüssels                                        |
| `DEV_STATS_APP_STORE_PRIVATE_KEY`    |          | Inhalt der `.p8`-Datei, base64                                   |
| `DEV_STATS_APP_STORE_VENDOR_NUMBER`  |          | Vendor-Nummer aus „Zahlungen und Finanzberichte“                 |
| `DEV_STATS_APP_STORE_APPS`           |          | Apple-IDs der Apps, durch Komma getrennt; leer für alle          |
| `DEV_STATS_APP_STORE_RATING_COUNTRY` | `de`     | Storefront für die Bewertung (iTunes Lookup)                     |
| `DEV_STATS_APP_STORE_REPORT_VERSION` | `1_0`    | Version des Summary Sales Report                                 |
| `DEV_STATS_APP_STORE_INTERVAL`       | `21600`  | Sekunden zwischen zwei Durchläufen                               |
