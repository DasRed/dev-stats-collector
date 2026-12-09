---
title: Dashboard
description: "Fertiges Home-Assistant-Dashboard für dev-stats-collector: eigene Karten für Pipelines, npm, Websites und Apps einbinden, YAML importieren und anpassen."
order: 50
slug: dashboard
section: Home Assistant
---

Im Repo liegt das Dashboard, das bei mir auf einem 8-Zoll-Tablet im Hochformat neben dem Schreibtisch hängt. Es besteht aus zwei Dateien im Ordner [homeassistant](https://github.com/DasRed/dev-stats-collector/tree/main/homeassistant):

- [dev-stats-cards.js](https://github.com/DasRed/dev-stats-collector/blob/main/homeassistant/dev-stats-cards.js) – eigene Karten, die die Sensoren des Collectors darstellen
- [dashboard.yaml](https://github.com/DasRed/dev-stats-collector/blob/main/homeassistant/dashboard.yaml) – das Dashboard mit vier Ansichten

![Übersicht des Dashboards mit Quellen-Status, den letzten Pipelines, vier Kennzahlen und Läufen pro Tag](../assets/dashboard.webp)

## Ansichten

| Ansicht   | Inhalt                                                                                         |
|-----------|------------------------------------------------------------------------------------------------|
| Übersicht | Status der Quellen, die letzten Pipelines mit live mitlaufender Dauer, vier Kennzahlen mit Verlauf, Läufe pro Tag |
| npm       | je Paket Version, Publish-Status und Downloads, darunter Downloads pro Tag gestapelt            |
| Websites  | je Website Klicks, Impressionen, CTR, Position und Top-Suchanfrage von Google und Bing, darunter Impressionen und Klicks pro Tag |
| Apps      | je App Downloads, Redownloads, Bewertung und Version, darunter Downloads pro Tag                 |

Das Layout ist für 800 × 1280 Pixel im Hochformat gebaut und ordnet sich im Querformat neu an. Die Texte in den Karten sind deutsch.

## Voraussetzungen

Diese Karten aus dem Marketplace (bis 2026.10: HACS):

| Karte                                                          | wofür                                      |
|----------------------------------------------------------------|--------------------------------------------|
| [button-card](https://github.com/custom-cards/button-card)     | Navigation oben                            |
| [apexcharts-card](https://github.com/RomRider/apexcharts-card) | Diagramme                                  |
| [layout-card](https://github.com/thomasloven/lovelace-layout-card) | Raster mit eigenem Layout fürs Hochformat |
| [card-mod](https://github.com/thomasloven/lovelace-card-mod)   | Höhe der Diagramme                         |

Optional sind [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) und das Theme „Frosted Glass Dark“ aus [Frosted Glass](https://github.com/wessamlauf/homeassistant-frosted-glass-themes).

## Karten einbinden

1. `dev-stats-cards.js` nach `/config/www/` kopieren.
2. Unter **Einstellungen → Dashboards → ⋮ → Ressourcen** eine Ressource anlegen: URL `/local/dev-stats-cards.js`, Typ **JavaScript-Modul**.
3. Die Seite neu laden (bei Tablets einmal hart neu laden).

> [!TIP]
> Nach einem Update der Datei hängst du eine Version an die URL, z. B. `/local/dev-stats-cards.js?v=2`. Sonst liefert der Browser noch lange die alte Fassung aus dem Cache.

## Dashboard importieren

1. Unter **Einstellungen → Dashboards** ein neues Dashboard anlegen, z. B. mit dem Pfad `walldisplay-actions`.
2. Das Dashboard öffnen, **Bearbeiten → ⋮ → Raw-Konfigurationseditor**.
3. Den Inhalt von `dashboard.yaml` einfügen und speichern.

Danach passt du drei Stellen an:

- **Diagramme auf npm und Apps:** Dort steht je Paket bzw. App eine Reihe mit fester Entity, z. B. `sensor.dev_stats_npm_esbuild_copy_plugin_downloads` oder `sensor.dev_stats_app_store_1080981061_downloads`. Trag deine eigenen ein. Die Listen und Kennzahlen finden neue Pakete, Websites und Apps dagegen von selbst.
- **Navigation:** Die Pfade beginnen mit `/walldisplay-actions/`. Heißt dein Dashboard anders, ersetze den Teil überall.
- **kiosk_mode:** Der Block blendet Kopfzeile und Seitenleiste für Benutzer mit „walldisplay“ im Namen aus, solange `input_boolean.walldisplay_kiosk` an ist. Ohne kiosk-mode oder mit eigener Logik löschst oder änderst du ihn.

## Eigene Karten

Die Karten kannst du auch einzeln in andere Dashboards setzen. Sie suchen sich ihre Entitäten selbst über das Präfix `sensor.dev_stats_`.

| Karte                          | Inhalt                                                       | Optionen                                    |
|--------------------------------|--------------------------------------------------------------|---------------------------------------------|
| `custom:dev-stats-runs-card`   | laufende und letzte GitHub-Actions-Läufe, Dauer zählt live mit | `max` (Anzahl Läufe, Standard 6)          |
| `custom:dev-stats-status-card` | Status jeder Quelle                                          | `columns` (Standard 2), `flat` (ohne Kartenrahmen) |
| `custom:dev-stats-kpi-card`    | eine Kennzahl mit Verlauf                                    | `kind`: `github`, `npm`, `web` oder `apps`  |
| `custom:dev-stats-npm-card`    | alle npm-Pakete mit Version, Publish-Status und Downloads     |                                             |
| `custom:dev-stats-sites-card`  | alle Websites mit Google- und Bing-Werten                     |                                             |
| `custom:dev-stats-apps-card`   | alle Apps aus App Store und Google Play                       |                                             |

Jede Karte nimmt außerdem `navigate` mit einem Pfad, zu dem sie beim Antippen wechselt.

```yaml
type: custom:dev-stats-kpi-card
kind: npm
navigate: /walldisplay-actions/npm
```
