FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY src/schema.ts ./src/schema.ts
USER node
EXPOSE 3000
CMD ["npm","run","api"]
