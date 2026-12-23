FROM node:latest
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install -g npm@latest --ignore-scripts && npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
    && node -e "require('argon2')"
COPY . .
CMD ["node", "server.js"]
