// Servidor opcional apenas para desenvolvimento. Não enviar à hospedagem.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
};
http
  .createServer((req, res) => {
    let relative;
    try {
      relative = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
    } catch {
      res.writeHead(400).end();
      return;
    }
    // URLs limpas, como na Hostinger: /produtos serve produtos.html.
    const clean = relative === "/" ? "/index.html" : relative;
    const file = path.resolve(
      root,
      `.${/^\/[a-z-]+$/.test(clean) ? `${clean}.html` : clean}`,
    );
    const inside = path.relative(root, file);
    if (inside.startsWith("..") || path.isAbsolute(inside)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404).end("Não encontrado");
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    });
  })
  .listen(4173, "127.0.0.1", () =>
    process.stdout.write("Local: http://127.0.0.1:4173\n"),
  );
