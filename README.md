# Evolnex Technologies

Run `node scripts/preview.cjs` from the repository root to open the site at [127.0.0.1:8476](http://127.0.0.1:8476/). Use Node.js 22 or newer. The preview serves public pages, assets, and the Astra route. The site deploys on Vercel with clean URLs and the same `/api/studio-astra` route.

The pricing page hosts the project estimator and annual revenue calculator. The homepage hosts the growth assessment and downloadable report. Resources contains the growth playbook. AstraQuote reads the existing data snapshots under `astraquote/`. The client portal and studio administration use the existing Express API.

## Astra

The same-origin assistant route connects to the existing hosted Astra Flash API. The chat offers a studio guide if the live service is temporarily unavailable. The browser saves conversations locally and imports older messages from the original Evolnex key and the prior preview. Storage is scoped to the site's origin. Export and import are available in the chat's Manage menu.

## Workspaces

Install the Express backend dependencies with `npm ci` from the backend directory before starting it on a new platform. The backend uses an adjacent SQLite database and uploads directory. Keep them on persistent storage when deploying the service.

## Public forms

Project briefs, website review requests, career applications, estimate requests, and playbook requests use the site's existing FormSubmit recipient. The growth audit sends to both FormSubmit and the existing leads CRM. AJAX forms wait for an accepted response, preserve inputs on failure, and offer the native FormSubmit route when AJAX delivery fails. The estimator and revenue calculator run locally. Astra and signed-in workspace forms use their own APIs.

The portfolio showcases six verified live deployments. Relay's preview uses the real workspace layout with sample conversations. The external link opens the private sign-in.
