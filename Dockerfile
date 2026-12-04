FROM node:22-alpine AS frontend-builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY src/main/Frontend ./src/main/Frontend
RUN npm run frontend:build && test -f src/main/Frontend/app/dist/index.html

FROM node:22-alpine AS runtime

WORKDIR /app

RUN apk add --no-cache postgresql-client

COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY src/main/Backend ./src/main/Backend
COPY --from=frontend-builder /app/src/main/Frontend/app/dist ./src/main/Frontend/app/dist
RUN test -f ./src/main/Frontend/app/dist/index.html
RUN chmod +x ./src/main/Backend/migrate_database.sh ./src/main/Backend/start-production.sh

ENV NODE_ENV=production
ENV PORT=3000
ENV AUTO_MIGRATE=true

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q -O - http://localhost:3000/health || exit 1

USER node

CMD ["sh", "./src/main/Backend/start-production.sh"]
