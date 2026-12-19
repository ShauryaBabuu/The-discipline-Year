# Stage 1: Build the React + Vite + TypeScript frontend
FROM node:24-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY shared ./shared

RUN npm run build

# Stage 2: Production Node.js 24 runtime (serves API + static dist/)
FROM node:24-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY package.json ./
COPY --from=builder /app/dist ./dist
COPY server ./server
COPY shared ./shared

RUN mkdir -p /app/data /var/data

EXPOSE 3001

CMD ["node", "server/index.ts"]
