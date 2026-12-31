/**
 * Minimal production static server for the built React app (dist/).
 *
 * Used when the frontend is deployed as a Render Web Service (which requires
 * a start command) instead of a Static Site. No dependencies.
 *
 * - Serves files from dist/
 * - Falls back to index.html for unknown paths (React Router deep links)
 * - Reads PORT/HOST from the environment (Render sets PORT)
 * - Long-caches hashed assets, never caches index.html
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("./dist", import.meta.url)));
const port = Number(process.env.PORT) || 4173;
const host = process.env.HOST || "0.0.0.0";

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

async function send(res, file) {
  const body = await readFile(file);
  const ext = extname(file).toLowerCase();
  res.writeHead(200, {
    "Content-Type": CONTENT_TYPES[ext] || "application/octet-stream",
    // Vite fingerprints asset filenames, so they can be cached forever.
    "Cache-Control":
      ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const safePath = normalize(urlPath).replace(/^([.]{2}[/\\])+/, "");
    let file = join(root, safePath);

    // Never serve outside dist/.
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }

    try {
      const info = await stat(file);
      if (info.isDirectory()) file = join(file, "index.html");
      await send(res, file);
    } catch {
      // Unknown path -> let React Router handle it.
      await send(res, join(root, "index.html"));
    }
  } catch (err) {
    console.error(err);
    res.writeHead(500).end("Internal Server Error");
  }
});

server.listen(port, host, () => {
  console.log(`Frontend serving ${root} on http://${host}:${port}`);
});
