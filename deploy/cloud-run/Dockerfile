FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --no-audit --no-fund
COPY src ./src
RUN ./node_modules/.bin/esbuild src/workers/serve.ts --bundle --platform=node --packages=external --outfile=server.cjs \
    && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
COPY --from=build /app/node_modules ./node_modules
RUN apt-get update && apt-get install -y --no-install-recommends procps ca-certificates \
    && ./node_modules/.bin/playwright install --with-deps chromium \
    && chmod -R a+rX /opt/browsers && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/server.cjs ./
USER node
CMD ["node", "server.cjs"]
