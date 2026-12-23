FROM node:24-alpine
WORKDIR /app
COPY *.html robots.txt sitemap.xml ./
COPY blog ./blog
COPY assets ./assets
COPY css ./css
COPY js ./js
COPY server ./server
RUN mkdir /data && chown node:node /data
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
USER node
EXPOSE 3000
CMD ["node", "server/server.js"]
