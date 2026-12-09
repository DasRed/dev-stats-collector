---
title: Datenquellen
description: "Zugangsdaten für dev-stats-collector: GitHub-Token, npm-Pakete, Google-Dienstkonto für Search Console und Play, Bing-API-Schlüssel und App Store Connect."
order: 30
slug: datenquellen
section: Einrichtung
---

Jede Quelle braucht ihre eigenen Zugangsdaten. Du richtest nur die ein, die du willst; die Variablen dazu stehen unter [Konfiguration](configuration.md).

## GitHub Actions

Lege unter **GitHub → Settings → Developer settings → Fine-grained tokens** ein Token an:

- Repository access: **All repositories**, damit neue Repos von selbst dazukommen
- Permissions: **Actions** (read) und **Metadata** (read), sonst nichts

Das Token kommt in `DEV_STATS_GITHUB_TOKEN`. Der Collector liest damit deine Repos und deren Workflow-Läufe, schreiben kann er nichts. Wenn du dem Token ein Ablaufdatum gibst, denk ans Erneuern; ein abgelaufenes Token zeigt der Status-Sensor als Fehler.

> [!NOTE]
> Das Rate Limit liegt bei 5.000 Anfragen pro Stunde. Durch ETags zählen nur geänderte Antworten, die Standardintervalle bleiben damit deutlich darunter.

## npm

npm braucht keine Zugangsdaten, die Download-Zahlen sind öffentlich. Trag die Pakete in `DEV_STATS_NPM_PACKAGES` ein.

Den Status des letzten Publish-Laufs holt der Collector aus GitHub: Er liest das Repo aus dem Feld `repository` der `package.json` und schaut nach dem letzten Lauf des Workflows `DEV_STATS_NPM_PUBLISH_WORKFLOW` auf `DEV_STATS_NPM_PUBLISH_BRANCH`. Dafür muss das GitHub-Token gesetzt sein.

## Google: Dienstkonto

Search Console und Google Play nutzen dasselbe Dienstkonto.

1. In der [Google Cloud Console](https://console.cloud.google.com) ein Projekt wählen oder anlegen.
2. Die **Google Search Console API** aktivieren.
3. Unter **IAM & Verwaltung → Dienstkonten** ein Dienstkonto anlegen und einen JSON-Schlüssel erzeugen.
4. Das JSON base64-kodiert in `DEV_STATS_GOOGLE_SERVICE_ACCOUNT` eintragen.

### Search Console

Füge die E-Mail-Adresse des Dienstkontos in der [Search Console](https://search.google.com/search-console) bei jeder Property unter **Einstellungen → Nutzer und Berechtigungen** als Nutzer hinzu; eingeschränkte Berechtigung reicht. Ohne `DEV_STATS_SEARCH_CONSOLE_SITES` nimmt der Collector alle Properties, die das Dienstkonto sieht.

> [!TIP]
> Meldet die Search Console, die E-Mail-Adresse existiere nicht, passiert das bei frisch angelegten Dienstkonten immer wieder. Dann hilft ein Dienstkonto, das es schon länger gibt.

### Google Play

1. In der Play Console unter **Nutzer und Berechtigungen** das Dienstkonto einladen, mit der Berechtigung **App-Informationen ansehen und Bulk-Berichte herunterladen**.
2. Unter **Berichte herunterladen → Statistiken** die **Cloud Storage URI** kopieren. Der Teil `pubsite_prod_rev_…` ist der Bucket und gehört in `DEV_STATS_PLAY_STORE_BUCKET`.

> [!NOTE]
> Bis die Berechtigung am Bucket ankommt, kann es dauern, teils bis zu einem Tag. Bis dahin meldet der Collector 403 und der Status-Sensor steht auf Fehler.

Die Play-Berichte sind Monatsdateien, die Google täglich aktualisiert. Anzeigenamen der Apps legst du mit `DEV_STATS_PLAY_STORE_APP_NAMES` fest, sonst erscheint der Paketname.

## Bing Webmaster Tools

In den [Bing Webmaster Tools](https://www.bing.com/webmasters) unter **Einstellungen → API-Zugriff** einen API-Schlüssel erzeugen und in `DEV_STATS_BING_API_KEY` eintragen. Ohne `DEV_STATS_BING_SITES` nimmt der Collector alle bestätigten Websites.

Bing fasst die Suchanfragen wochenweise zusammen; die Top-Suchanfragen sind die der letzten Woche. Neue Websites liefern anfangs oft nur Nullen.

## App Store Connect

1. In [App Store Connect](https://appstoreconnect.apple.com) unter **Benutzer und Zugriff → Integrationen → App Store Connect API** einen **Team-Schlüssel** mit der Rolle **Sales**, **Finance** oder **Admin** anlegen.
2. Issuer-ID und Key-ID notieren und die `.p8`-Datei herunterladen (das geht nur einmal).
3. Die `.p8`-Datei base64-kodiert in `DEV_STATS_APP_STORE_PRIVATE_KEY` eintragen.
4. Die Vendor-Nummer steht unter **Zahlungen und Finanzberichte** oben links neben dem Namen des Kontos.

Der Collector lädt die täglichen Summary Sales Reports (Pacific Time) und hebt sie im Cache auf, danach holt er nur noch fehlende Tage. Bewertungen kommen aus dem öffentlichen iTunes Lookup eines Storefronts (`DEV_STATS_APP_STORE_RATING_COUNTRY`).

## Verzögerung der Daten

npm, App Store, Google Play und Search Console liefern einen Tag erst mit ein bis drei Tagen Verzögerung. Jeder Zeitraum endet deshalb mit dem letzten Tag, für den es Daten gibt; das Datum steht im Attribut `last_date`.
