FROM node:latest AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install -g npm@latest --ignore-scripts && npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:latest
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/turbospot/browser/ /usr/share/nginx/html/
