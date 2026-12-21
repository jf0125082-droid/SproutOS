# SproutOS hosted deployment

SproutOS runs as a small Node container on a Docker-compatible host such as Suga. The container serves the app and static assets on the host-provided `PORT` (default `8080`). No search API key or paid service is required.

The built-in browser uses Google web search in an embedded browser frame, so searches remain inside SproutOS. This uses Google's `igu=1` iframe mode, which is not a documented integration API and could change. If Google blocks the frame, use the browser's external-open button.

For local development, run `node search-server.js` from this folder and open `http://127.0.0.1:8080/`.
