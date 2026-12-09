FROM node:26-alpine

ENV NODE_ENV=production
ENV DEV_STATS_SERVER_HOST=0.0.0.0
ENV DEV_STATS_SERVER_PORT=40180
ENV DEV_STATS_DATA_PATH=/var/www/data

WORKDIR /var/www

# dist/index.js is one bundle with every dependency, package.json only provides the version
COPY ./package.json /var/www/package.json
COPY ./dist /var/www/dist

# cache of App Store reports, GitHub runs and published entities, mount a volume to keep it across updates
RUN mkdir -p /var/www/data

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:' + process.env.DEV_STATS_SERVER_PORT + '/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "start"]
