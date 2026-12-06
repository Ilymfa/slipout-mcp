FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY src ./src

RUN chmod +x ./src/index.mjs

ENTRYPOINT ["node", "/app/src/index.mjs"]
