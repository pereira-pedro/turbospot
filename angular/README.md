# TurboSpot UI

Use the [repository guide](../README.md) to run the stack. The Angular app uses standalone components, reactive forms, Material pagination and a relative API path. The production Nginx configuration handles HTTPS, API proxying and deep links.

Run `npm ci`, `npm run lint`, `npm test` and `npm run build` in this directory. The production output is `dist/turbospot/browser`. For UI development, `npm start` proxies `/api` to a test service at `localhost:3000`. The Compose API is private. Run `bash tests/run.sh` from the repository root for full-stack Chromium coverage.
