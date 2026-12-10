import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "diosbrillo_admin_session";
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 4096;
const sessions = new Map();
const loginFailures = new Map();

function sendJson(response, status, payload, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    let bytes = 0;
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      bytes += Buffer.byteLength(chunk);
      if (bytes > MAX_BODY_BYTES) {
        body = null;
        return;
      }
      if (body !== null) body += chunk;
    });
    request.on("end", () => {
      if (body === null) {
        reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Invalid JSON request."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function getSessionToken(request) {
  const cookieHeader = request.headers.cookie || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie?.slice(SESSION_COOKIE.length + 1);
}

function constantTimeStringEqual(first, second) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);
  return firstBuffer.length === secondBuffer.length && timingSafeEqual(firstBuffer, secondBuffer);
}

function getCredentials(env) {
  const salt = env.ADMIN_PASSWORD_SALT;
  const hash = env.ADMIN_PASSWORD_HASH;
  if (!env.ADMIN_USERNAME || !salt || !/^[\da-f]{32}$/i.test(salt) || !/^[\da-f]{128}$/i.test(hash || "")) {
    return null;
  }
  return { username: env.ADMIN_USERNAME, salt: Buffer.from(salt, "hex"), hash: Buffer.from(hash, "hex") };
}

function createAuthMiddleware(env) {
  const credentials = getCredentials(env);
  const secureCookie = env.ADMIN_COOKIE_SECURE === "true" ? "; Secure" : "";

  return (request, response, next) => {
    const requestPath = new URL(request.url || "/", "http://localhost").pathname;
    const path = requestPath.startsWith("/api/auth/")
      ? requestPath.slice("/api/auth".length)
      : requestPath;
    if (!["/login", "/logout", "/session"].includes(path)) {
      next();
      return;
    }

    void (async () => {
      if (path === "/session" && request.method === "GET") {
        const token = getSessionToken(request);
        const expiresAt = token ? sessions.get(token) : undefined;
        if (!expiresAt || expiresAt <= Date.now()) {
          if (token) sessions.delete(token);
          sendJson(response, 200, { authenticated: false });
          return;
        }
        sendJson(response, 200, { authenticated: true });
        return;
      }

      if (path === "/login" && request.method === "POST") {
        if (!credentials) {
          sendJson(response, 503, { error: "Admin login is not configured on this server." });
          return;
        }
        const clientAddress = request.socket.remoteAddress || "unknown";
        const failureState = loginFailures.get(clientAddress);
        if (failureState && failureState.resetAt > Date.now() && failureState.count >= 5) {
          sendJson(response, 429, { error: "Too many sign-in attempts. Try again in 15 minutes." });
          return;
        }
        if (failureState && failureState.resetAt <= Date.now()) loginFailures.delete(clientAddress);

        const payload = await readJson(request);
        if (typeof payload.username !== "string" || typeof payload.password !== "string") {
          sendJson(response, 400, { error: "Enter a username and password." });
          return;
        }

        const submittedHash = scryptSync(payload.password, credentials.salt, 64);
        const usernameMatches = constantTimeStringEqual(payload.username, credentials.username);
        if (!usernameMatches || !timingSafeEqual(submittedHash, credentials.hash)) {
          const current = loginFailures.get(clientAddress);
          loginFailures.set(clientAddress, {
            count: (current?.count || 0) + 1,
            resetAt: current?.resetAt > Date.now() ? current.resetAt : Date.now() + 15 * 60 * 1000,
          });
          sendJson(response, 401, { error: "Incorrect username or password." });
          return;
        }
        loginFailures.delete(clientAddress);

        const token = randomBytes(32).toString("base64url");
        sessions.set(token, Date.now() + SESSION_LIFETIME_MS);
        sendJson(response, 200, { authenticated: true }, {
          "Set-Cookie": `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_LIFETIME_MS / 1000}${secureCookie}`,
        });
        return;
      }

      if (path === "/logout" && request.method === "POST") {
        const token = getSessionToken(request);
        if (token) sessions.delete(token);
        sendJson(response, 200, { authenticated: false }, {
          "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureCookie}`,
        });
        return;
      }

      sendJson(response, 405, { error: "Method not allowed." }, { Allow: path === "/session" ? "GET" : "POST" });
    })().catch((error) => {
      if (!response.headersSent) {
        sendJson(response, error.status || 500, {
          error: error.status ? error.message : "Admin authentication failed.",
        });
      }
      if (!error.status) console.error("Admin authentication error:", error);
    });
  };
}

export function createAdminAuthMiddleware(env) {
  return createAuthMiddleware(env);
}

export default function adminAuthPlugin(env) {
  const middleware = createAdminAuthMiddleware(env);
  const useAuthMiddleware = (server) => {
    server.middlewares.use("/api/auth", middleware);
  };

  return {
    name: "diosbrillo-admin-auth",
    configureServer: useAuthMiddleware,
    configurePreviewServer: useAuthMiddleware,
  };
}
