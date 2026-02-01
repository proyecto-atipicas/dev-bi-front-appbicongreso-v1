FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm install

ARG CACHE_BUSTER=1
RUN echo "Cache bust: $CACHE_BUSTER"

COPY . .

RUN npm run build

ENV PORT=3000

CMD ["npm", "run", "start"]