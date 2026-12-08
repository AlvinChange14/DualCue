# DualCue sync server (Node.js + built-in SQLite). Data is stored in /data.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY extension ./extension
ENV NODE_ENV=production PORT=8787 DB_PATH=/data/dualcue.db
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 8787
USER node
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "--no-warnings=ExperimentalWarning", "server/src/node.js"]
