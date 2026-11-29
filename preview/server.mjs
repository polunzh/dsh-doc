import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export function startServer(port = 0) {
  return new Promise((resolvePromise, reject) => {
    const server = createServer((req, res) => {
      let url;
      try {
        url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
      } catch {
        res.writeHead(400, { "content-type": "text/plain" });
        res.end("Bad Request");
        return;
      }
      let filePath = resolve(root, url.pathname.replace(/^\//, ""));
      if (url.pathname === "/" || url.pathname === "/preview" || url.pathname === "/preview/") {
        filePath = join(root, "preview", "index.html");
      }
      if (!filePath.startsWith(root + sep)) {
        res.writeHead(403, { "content-type": "text/plain" });
        res.end("Forbidden");
        return;
      }
      try {
        if (existsSync(filePath) && statSync(filePath).isFile()) {
          const data = readFileSync(filePath);
          const ext = extname(filePath).toLowerCase();
          res.writeHead(200, { "content-type": MIME[ext] || "application/octet-stream" });
          res.end(data);
          return;
        }
      } catch {
        res.writeHead(500, { "content-type": "text/plain" });
        res.end("Internal Server Error");
        return;
      }
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("Not Found");
    });
    server.listen(port, "127.0.0.1", () => {
      const addr = server.address();
      resolvePromise({ server, port: addr.port });
    });
    server.on("error", reject);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await startServer(3890);
  console.log(`Preview server running at http://127.0.0.1:${port}`);
}
