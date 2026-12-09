# Build stage: compile the Vite app
FROM node:22-alpine AS build
WORKDIR /repo/apps/mobile
COPY apps/mobile/package.json apps/mobile/package-lock.json ./
RUN npm ci
COPY apps/mobile/ ./
COPY packages/shared/ /repo/packages/shared/
COPY packages/design-tokens/ /repo/packages/design-tokens/
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Serve stage: static files behind nginx
FROM nginx:1.27-alpine
# nginx image fills ${PORT} in templates at start; Render sets PORT, default 80 elsewhere
ENV PORT=80
COPY apps/mobile/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/mobile/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -qO- http://127.0.0.1:${PORT}/ >/dev/null || exit 1
