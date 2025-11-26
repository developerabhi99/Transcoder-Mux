FROM node:18-alpine

RUN apk update
RUN apk upgrade
RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY package.json .
COPY package-lock.json .
RUN npm install

COPY config ./config
COPY videos ./videos
COPY transcodedvideo ./transcodedvideo
COPY index.js .

CMD [ "npm","start" ]