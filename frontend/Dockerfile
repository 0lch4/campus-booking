FROM node:26-alpine AS build

WORKDIR /app

# Dependencies go in their own layer, so code changes don't reinstall them
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build


FROM nginx:1.30-alpine

# Backend address for the /api proxy, filled into the config on container start
ENV BACKEND_URL=http://backend:8000

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
