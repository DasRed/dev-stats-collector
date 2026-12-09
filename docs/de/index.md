---
title: Überblick
description: dev-stats-collector sammelt npm-Downloads, GitHub-Actions-Läufe, Search-Console-, Bing- und Store-Zahlen und meldet sie per MQTT an Home Assistant.
order: 0
section: Einstieg
---

## Was ist dev-stats-collector?

dev-stats-collector ist ein kleiner Dienst in Node.js, der als Docker-Container läuft. Er holt regelmäßig Kennzahlen rund um deine eigenen Projekte ab und meldet sie per MQTT-Discovery an Home Assistant. Dort tauchen sie als ganz normale Sensoren auf – für Dashboards, Automationen oder ein Walldisplay neben dem Schreibtisch.

![Dashboard mit Pipelines, Kennzahlen und Pipeline-Läufen pro Tag auf einem Tablet im Hochformat](../assets/dashboard.webp)

## Datenquellen

| Quelle                    | Was du bekommst                                                                                  |
|---------------------------|--------------------------------------------------------------------------------------------------|
| GitHub Actions            | laufende Workflows, die letzten Läufe über alle deine Repos (neue Repos inklusive), Läufe pro Tag, Erfolgsquote |
| npm                       | Downloads pro Tag, Version, Veröffentlichungsdatum und Status des Publish-Workflows je Paket      |
| Google Search Console     | Klicks, Impressionen, CTR, Position und Top-Suchanfragen je Website                               |
| Bing Webmaster Tools      | Klicks, Impressionen, CTR und Top-Suchanfragen je Website                                         |
| App Store Connect         | Downloads, Redownloads, Updates, Bewertung und Version je App (neue Apps inklusive)               |
| Google Play               | Installationen, Deinstallationen, aktive Installationen und Bewertung je App (neue Apps inklusive) |

Jede Quelle ist optional. Sie läuft, sobald ihre Zugangsdaten gesetzt sind; alles andere bleibt aus.

## So funktioniert es

- Jede Quelle läuft in ihrem eigenen Takt: GitHub alle paar Sekunden, npm und die Suchmaschinen stündlich, die Stores alle sechs Stunden.
- Werte mit Verlauf haben das Attribut `series` mit einem Wert pro Tag. Damit zeichnen Karten wie [apexcharts-card](https://github.com/RomRider/apexcharts-card) direkt Diagramme, ohne Recorder-Historie.
- Jedes Paket, jede Website und jede App bekommt ein eigenes Gerät in Home Assistant. Summen über alle stehen im Gerät „Dev Stats“, der Zustand jeder Quelle im Gerät „Dev Stats Collector“.
- Fällt ein Paket, eine Website oder eine App aus der Konfiguration, verschwinden ihre Entitäten von selbst.
- GitHub fragt der Collector mit ETags ab; unveränderte Antworten zählen nicht gegen das Rate Limit. Läuft eine Pipeline, schaut er alle fünf Sekunden nach dem Stand.

## Was gehört dazu?

- der Container ([Installation](installation.md))
- die Umgebungsvariablen ([Konfiguration](configuration.md)) und die Zugangsdaten der Quellen ([Datenquellen](sources.md))
- eine Übersicht aller Sensoren ([Entitäten](entities.md))
- ein fertiges Dashboard samt eigenen Karten im Repo ([Dashboard](dashboard.md))

## Status

Aktiv. Der Collector läuft bei mir seit Dezember 2026 und füttert ein Walldisplay mit meinen Pipelines, npm-Paketen, Websites und Apps.
