SproutOS hosted deployment
==========================

This folder is a small Node container so SproutOS and its Brave search endpoint run on the same host. Use a Docker-compatible host such as the Suga deploy package. A static-only drop (for example, a plain Netlify Drop) cannot run the secure search endpoint by itself.

Before deploying, add BRAVE_SEARCH_API_KEY in the host's private environment-variable or secret settings. Do not put the key into index.html, JavaScript, this folder, or the deployment ZIP. The container reads the key on the server and calls Brave's Web Search API; the browser receives only public search result fields.

The container listens on the host-provided PORT (default 8080). Deploy this entire SproutOS folder as a Docker service and open the service URL. Search requests go to /api/search on the same origin, so all visitors can see Brave results in SproutOS without needing their own key.

For local development, set BRAVE_SEARCH_API_KEY in the process environment, then run `node search-server.js` from this folder and open http://127.0.0.1:8080/.

The search endpoint limits each client to 30 uncached requests per minute and caches identical searches briefly to reduce API use.
