const { createServer } = require("node:http");
const { createReadStream } = require("node:fs");
const { stat } = require("node:fs/promises");
const path = require("node:path");
const astra = require("../api/studio-astra.js");

const port = Number(process.env.PORT || 8476);
const root = path.resolve(__dirname, "..");
const host = "127.0.0.1";
process.env.EVOLNEX_PREVIEW_ORIGIN = "http://" + host + ":" + port;
const mime = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, process.env.EVOLNEX_PREVIEW_ORIGIN);
    const route = decodeURIComponent(url.pathname);
    if (route === "/api/studio-astra") return await astra(request, response);
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405).end();
      return;
    }
    let name = route === "/" ? "index.html" : route.slice(1);
    if (name === "astraquote" || name === "astraquote/")
      name = "astraquote/index.html";
    if (/^[a-z-]+$/.test(name)) name += ".html";
    if (
      !/^(?:[a-z_-]+\.html|assets\/[a-z\d/_\-.]+|astraquote\/(?:index\.html|leads\.json|stats\.json))$/i.test(
        name,
      ) ||
      name.split("/").some((segment) => segment.startsWith("."))
    ) {
      response.writeHead(404).end("Page not found.");
      return;
    }
    const file = path.resolve(root, name);
    const entry = await stat(file);
    if (!entry.isFile()) return response.writeHead(404).end("Page not found.");
    response.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "Content-Length": entry.size,
      "Cache-Control": "no-cache",
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(file).pipe(response);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end("Page not found.");
  }
}).listen(port, host, () =>
  console.log("Evolnex preview: " + process.env.EVOLNEX_PREVIEW_ORIGIN),
);
