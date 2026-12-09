# dev-stats-collector

Collects developer statistics and publishes them to [Home Assistant](https://www.home-assistant.io) via MQTT discovery, shipped as a Docker image:

- **GitHub Actions** – running workflow runs and the latest runs across all own repositories (new repositories included), runs per day and success rate
- **npm** – daily downloads, version, publish date and the state of the publish workflow per package
- **Google Search Console** and **Bing Webmaster Tools** – clicks, impressions, CTR, position and top queries per site
- **App Store** and **Google Play** – downloads, installs, rating and version per app (new apps included)

Every value with a history carries the attribute `series` (one value per day) for charts. The folder [homeassistant](homeassistant) contains a ready-made dashboard with its own cards.

Documentation: https://www.marco-starker.de/en/projects/dev-stats-collector/docs
(Deutsch: https://www.marco-starker.de/de/projekte/dev-stats-collector/doku)

## Quick start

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

Every source is enabled as soon as its credentials are set. All variables are documented in [.env.example](.env.example) and in the documentation. The folder on the host must be writable for uid 1000.

## Local development

Requires Node.js 26 and npm 11.

```sh
npm ci
cp .env.example .env   # set DEV_STATS_MQTT_URL and at least one source
npm run dev
npm test
npm run build          # tsc --noEmit && tsdown → dist/index.js (one bundle, no runtime dependencies)
```

Releases are created by semantic-release in CI (`DasRed/github-workflows`, `node-docker.yml`) from Conventional Commits on `main`.

## License

[MIT](LICENSE)
