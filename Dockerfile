FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV TIVRIN_TOPIC=remote
ENV TIVRIN_LIMIT=8
ENV TIVRIN_INTERVAL_SEC=3600
ENV TIVRIN_STATE_FILE=/data/seen.json
VOLUME ["/data"]
CMD ["node", "src/bot.mjs", "--watch"]
