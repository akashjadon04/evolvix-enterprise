# Evolnex Technologies

The site uses static HTML, CSS, and JavaScript. From the repository root, run `python3 -m http.server 8476` and open [the local preview](http://127.0.0.1:8476/). The deployment uses Vercel clean URLs. Existing `.html` routes are also present in the checkout.

The project estimator is on the pricing page. The homepage hosts the growth assessment and its PDF report. Resources contains the downloadable playbook. AstraQuote uses the existing data snapshots under `astraquote/`. The client portal and studio administration use the existing Express API.

## Astra assistant

Deploy the updated `backend/` service and set `ASTRA_OPENROUTER_API_KEY` and `ASTRA_OPENROUTER_MODEL` in its server environment for live answers. Use `ASTRA_ALLOWED_ORIGINS` for additional preview origins, separated by commas. The studio guide handles service, pricing, and portal questions when the live service is unavailable or unconfigured.

Install the backend dependencies with `npm ci` from the backend directory before starting it on a new platform. The repository's existing server uses an adjacent SQLite database and uploads directory. Keep them on persistent storage when deploying the service.
