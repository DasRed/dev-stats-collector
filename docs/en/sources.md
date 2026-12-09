---
title: Data sources
description: "Get the credentials for dev-stats-collector: GitHub token, npm packages, Google service account for Search Console and Play, Bing API key and App Store Connect."
order: 30
slug: data-sources
section: Setup
---

Every source needs its own credentials. Set up only the ones you want; the variables are listed under [Configuration](configuration.md).

## GitHub Actions

Create a token under **GitHub → Settings → Developer settings → Fine-grained tokens**:

- Repository access: **All repositories**, so new repositories are picked up on their own
- Permissions: **Actions** (read) and **Metadata** (read), nothing else

The token goes into `DEV_STATS_GITHUB_TOKEN`. The collector reads your repositories and their workflow runs with it and cannot write anything. If you give the token an expiration date, remember to renew it; an expired token shows up as an error in the status sensor.

> [!NOTE]
> The rate limit is 5,000 requests per hour. Thanks to ETags only changed answers count, so the default intervals stay well below it.

## npm

npm needs no credentials, the download figures are public. Put the packages into `DEV_STATS_NPM_PACKAGES`.

The state of the latest publish run comes from GitHub: the collector reads the repository from the `repository` field of the `package.json` and looks for the latest run of the workflow `DEV_STATS_NPM_PUBLISH_WORKFLOW` on `DEV_STATS_NPM_PUBLISH_BRANCH`. This needs the GitHub token.

## Google: service account

Search Console and Google Play share the same service account.

1. Pick or create a project in the [Google Cloud Console](https://console.cloud.google.com).
2. Enable the **Google Search Console API**.
3. Under **IAM & Admin → Service accounts**, create a service account and a JSON key.
4. Put the JSON base64 encoded into `DEV_STATS_GOOGLE_SERVICE_ACCOUNT`.

### Search Console

In [Search Console](https://search.google.com/search-console), add the e-mail address of the service account as a user to every property under **Settings → Users and permissions**; restricted permission is enough. Without `DEV_STATS_SEARCH_CONSOLE_SITES` the collector takes every property the service account can see.

> [!TIP]
> If Search Console says the e-mail address does not exist, that happens with freshly created service accounts every now and then. A service account that has existed for a while helps.

### Google Play

1. In the Play Console under **Users and permissions**, invite the service account with the permission **View app information and download bulk reports**.
2. Under **Download reports → Statistics**, copy the **Cloud Storage URI**. The `pubsite_prod_rev_…` part is the bucket and goes into `DEV_STATS_PLAY_STORE_BUCKET`.

> [!NOTE]
> It can take a while, sometimes up to a day, until the permission reaches the bucket. Until then the collector gets a 403 and the status sensor shows an error.

The Play reports are monthly files that Google updates daily. Set display names of the apps with `DEV_STATS_PLAY_STORE_APP_NAMES`, otherwise the package name is shown.

## Bing Webmaster Tools

In [Bing Webmaster Tools](https://www.bing.com/webmasters), create an API key under **Settings → API access** and put it into `DEV_STATS_BING_API_KEY`. Without `DEV_STATS_BING_SITES` the collector takes every verified site.

Bing aggregates queries weekly; the top queries are those of the latest week. New sites often deliver only zeros at first.

## App Store Connect

1. In [App Store Connect](https://appstoreconnect.apple.com) under **Users and Access → Integrations → App Store Connect API**, create a **team key** with the role **Sales**, **Finance** or **Admin**.
2. Note the issuer id and key id and download the `.p8` file (this works only once).
3. Put the `.p8` file base64 encoded into `DEV_STATS_APP_STORE_PRIVATE_KEY`.
4. The vendor number is shown under **Payments and Financial Reports** at the top left next to the account name.

The collector loads the daily Summary Sales Reports (Pacific Time) and keeps them in the cache; after that it only fetches missing days. Ratings come from the public iTunes lookup of one storefront (`DEV_STATS_APP_STORE_RATING_COUNTRY`).

## Delay of the data

npm, App Store, Google Play and Search Console deliver a day only one to three days later. Every period therefore ends with the latest day that has data; the date is in the attribute `last_date`.
