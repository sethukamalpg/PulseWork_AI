# PulseWorks Student Frontend

This is a separate student starter copied from `frontend`. The original frontend is unchanged.

The pages and styling are included, but there are no backend requests or authentication checks. Look for `TODO` comments in `src/` to find the functions students can implement.

## Run the frontend

```sh
npm install
npm run dev
```

The API client placeholder is in `src/services/api.js`. Add frontend-to-backend integration there when you are ready.

## Run with Docker

Build and start the production frontend:

```sh
docker compose up --build
```

Open http://localhost:8080.

The container proxies `/api` requests to `http://localhost:22000` on the Docker host. Use `VITE_API_BASE_URL` as a build argument when a different API path is required:

```sh
docker compose build --build-arg VITE_API_BASE_URL=https://api.example.com/v1
docker compose up
```
