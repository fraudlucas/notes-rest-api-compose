FROM node:22-alpine AS development

WORKDIR /app
COPY package*.json .
RUN npm ci
COPY . .
CMD ["npm", "run", "dev"]


FROM node:22-alpine AS production-dependencies

WORKDIR /app
COPY package*.json .
RUN npm ci --only=production


FROM gcr.io/distroless/nodejs22-debian12 AS production

WORKDIR /app
COPY --from=production-dependencies /app/node_modules node_modules
COPY src src
CMD ["src/server.js"]