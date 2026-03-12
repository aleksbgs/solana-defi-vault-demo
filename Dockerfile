FROM node:20-alpine AS base

WORKDIR /app

COPY app/package.json app/package-lock.json* ./app/
WORKDIR /app/app
RUN npm install

COPY app/tsconfig.json ./tsconfig.json
COPY app/src ./src

RUN npm run build

CMD ["npm", "run", "start"]

