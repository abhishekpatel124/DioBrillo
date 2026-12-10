import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { createAdminAuthMiddleware } from "./adminAuth.js";
import { createAccountApi } from "./accountApi.js";

const distDirectory = resolve(process.cwd(), "dist");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

async function loadLocalCredentials() {
  let contents;
  try {
    contents = await readFile(resolve(process.cwd(), ".env.local"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }

  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !match[1].startsWith("#") && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2];
    }
  }
}

function sendNotFound(response) {
  response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Not found");
}

async function serveFile(request, response) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    sendNotFound(response);
    return;
  }

  const requestedPath = pathname === "/" ? "index.html" : pathname.slice(1);
  let filePath = resolve(distDirectory, requestedPath);
  if (!filePath.startsWith(`${distDirectory}${sep}`) && filePath !== distDirectory) {
    sendNotFound(response);
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (fileStat.isDirectory()) filePath = resolve(filePath, "index.html");
  } catch {
    if (extname(pathname)) {
      sendNotFound(response);
      return;
    }
    filePath = resolve(distDirectory, "index.html");
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    if (error.code === "ENOENT") sendNotFound(response);
    else {
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Could not read the requested file.");
      console.error("Static file error:", error);
    }
  }
}

await loadLocalCredentials();

const authMiddleware = createAdminAuthMiddleware(process.env);
const accountApi = createAccountApi(process.env);
const server = createServer((request, response) => {
  if ((request.url || "").startsWith("/api/auth/")) {
    authMiddleware(request, response, () => sendNotFound(response));
    return;
  }

  if ((request.url || "").startsWith("/api/account/") || (request.url || "").startsWith("/api/orders")) {
    void accountApi(request, response);
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  void serveFile(request, response);
});

const port = Number(process.env.PORT || 4173);
server.listen(port, "0.0.0.0", () => {
  process.stdout.write(`Diosbrillo is listening on port ${port}.\n`);
});
