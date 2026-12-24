import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".html": "text/html",
  ".css": "text/css",
  ".woff2": "font/woff2",
};
createServer(async (req, res) => {
  try {
    const name =
      new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    if (!/^[a-z0-9_.\/-]+$/i.test(name) || name.includes("..")) throw Error();
    const body = await readFile(new URL("./web/" + name, import.meta.url));
    res.writeHead(200, {
      "Content-Type": types[extname(name)] || "text/plain",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(Number(process.env.RECRATE_PORT || 4192), "127.0.0.1", function () {
  console.log("http://127.0.0.1:" + this.address().port + "/");
});
