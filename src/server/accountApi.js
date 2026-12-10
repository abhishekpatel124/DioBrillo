import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const SESSION_COOKIE = "diosbrillo_customer_session";
const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
const MAX_BODY_BYTES = 16 * 1024;
const STORE_PATH = resolve(process.cwd(), ".data", "store.json");
const sessions = new Map();
const loginFailures = new Map();
let storePromise;
let writeQueue = Promise.resolve();

function sendJson(response, status, payload, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolveBody, reject) => {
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
        resolveBody(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Invalid JSON request."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

async function getStore() {
  if (!storePromise) {
    storePromise = readFile(STORE_PATH, "utf8")
      .then((contents) => JSON.parse(contents))
      .catch((error) => {
        if (error.code === "ENOENT") return { users: [], orders: [] };
        throw error;
      });
  }
  return storePromise;
}

async function saveStore(store) {
  const operation = writeQueue.then(async () => {
    await mkdir(dirname(STORE_PATH), { recursive: true });
    const temporaryPath = `${STORE_PATH}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
    await rename(temporaryPath, STORE_PATH);
  });
  writeQueue = operation.catch(() => {});
  await operation;
}

function getSessionToken(request) {
  const cookieHeader = request.headers.cookie || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie?.slice(SESSION_COOKIE.length + 1);
}

function getCurrentUser(request) {
  const token = getSessionToken(request);
  const session = token ? sessions.get(token) : undefined;
  if (!session || session.expiresAt <= Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return { id: session.userId, name: session.name, email: session.email };
}

function cookieOptions(env) {
  return `HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_LIFETIME_SECONDS}${env.NODE_ENV === "production" || env.ADMIN_COOKIE_SECURE === "true" ? "; Secure" : ""}`;
}

function createSession(user, env) {
  const token = randomBytes(32).toString("base64url");
  sessions.set(token, {
    userId: user.id,
    name: user.name,
    email: user.email,
    expiresAt: Date.now() + SESSION_LIFETIME_SECONDS * 1000,
  });
  return {
    "Set-Cookie": `${SESSION_COOKIE}=${token}; ${cookieOptions(env)}`,
  };
}

function normalizedEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function validEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function rateLimit(request) {
  const address = request.socket.remoteAddress || "unknown";
  const previous = loginFailures.get(address);
  if (previous?.resetAt > Date.now() && previous.count >= 10) return false;
  if (previous && previous.resetAt <= Date.now()) loginFailures.delete(address);
  return true;
}

function recordFailure(request) {
  const address = request.socket.remoteAddress || "unknown";
  const previous = loginFailures.get(address);
  loginFailures.set(address, {
    count: (previous?.resetAt > Date.now() ? previous.count : 0) + 1,
    resetAt: previous?.resetAt > Date.now() ? previous.resetAt : Date.now() + 15 * 60 * 1000,
  });
}

function clearFailures(request) {
  loginFailures.delete(request.socket.remoteAddress || "unknown");
}

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function authenticate(request, response) {
  const user = getCurrentUser(request);
  if (!user) {
    sendJson(response, 401, { error: "Sign in to continue." });
    return null;
  }
  return user;
}

async function createOrder(request, response, user) {
  const payload = await readJson(request);
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 50) {
    sendJson(response, 400, { error: "Your order must contain between 1 and 50 items." });
    return;
  }

  const items = [];
  for (const item of payload.items) {
    if (
      !item ||
      typeof item !== "object" ||
      (typeof item.productId !== "string" && typeof item.productId !== "number") ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 120 ||
      !Number.isSafeInteger(item.price) ||
      item.price < 1 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      sendJson(response, 400, { error: "One or more order items are invalid." });
      return;
    }
    items.push({
      productId: String(item.productId),
      name: item.name.trim(),
      price: item.price,
      quantity: item.quantity,
    });
  }

  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  if (!Number.isSafeInteger(subtotal)) {
    sendJson(response, 400, { error: "The order total is too large." });
    return;
  }
  const deliveryCharge = subtotal > 0 && subtotal < 999 ? 40 : 0;
  const order = {
    id: randomUUID(),
    userId: user.id,
    createdAt: new Date().toISOString(),
    items,
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
  };

  const store = await getStore();
  store.orders.push(order);
  await saveStore(store);
  sendJson(response, 201, { order });
}

export function createAccountApi(env = process.env) {
  return async (request, response) => {
    const url = new URL(request.url || "/", "http://localhost");
    const path = url.pathname;
    try {
      if (path === "/api/account/session" && request.method === "GET") {
        const user = getCurrentUser(request);
        sendJson(response, 200, { user });
        return;
      }

      if (path === "/api/account/register" && request.method === "POST") {
        if (!rateLimit(request)) {
          sendJson(response, 429, { error: "Too many attempts. Try again in 15 minutes." });
          return;
        }
        const payload = await readJson(request);
        if (!payload || typeof payload !== "object") {
          recordFailure(request);
          sendJson(response, 400, { error: "Enter your name, email, and password." });
          return;
        }
        const name = typeof payload.name === "string" ? payload.name.trim() : "";
        const email = normalizedEmail(payload.email);
        if (!name || name.length > 80 || !validEmail(email)) {
          recordFailure(request);
          sendJson(response, 400, { error: "Enter your name and a valid email address." });
          return;
        }
        if (typeof payload.password !== "string" || payload.password.length < 10 || Buffer.byteLength(payload.password) > 128) {
          recordFailure(request);
          sendJson(response, 400, { error: "Choose a password between 10 and 128 bytes." });
          return;
        }

        const store = await getStore();
        if (store.users.some((user) => user.email === email)) {
          recordFailure(request);
          sendJson(response, 409, { error: "An account with this email already exists." });
          return;
        }
        const salt = randomBytes(16);
        const user = {
          id: randomUUID(),
          name,
          email,
          salt: salt.toString("hex"),
          passwordHash: scryptSync(payload.password, salt, 64).toString("hex"),
          createdAt: new Date().toISOString(),
        };
        store.users.push(user);
        await saveStore(store);
        clearFailures(request);
        sendJson(response, 201, { user: safeUser(user) }, createSession(user, env));
        return;
      }

      if (path === "/api/account/login" && request.method === "POST") {
        if (!rateLimit(request)) {
          sendJson(response, 429, { error: "Too many sign-in attempts. Try again in 15 minutes." });
          return;
        }
        const payload = await readJson(request);
        if (!payload || typeof payload !== "object") {
          sendJson(response, 400, { error: "Enter your email and password." });
          return;
        }
        const email = normalizedEmail(payload.email);
        if (!email || typeof payload.password !== "string") {
          sendJson(response, 400, { error: "Enter your email and password." });
          return;
        }
        const store = await getStore();
        const user = store.users.find((item) => item.email === email);
        const salt = user ? Buffer.from(user.salt, "hex") : Buffer.alloc(16);
        const expectedHash = user ? Buffer.from(user.passwordHash, "hex") : Buffer.alloc(64);
        const submittedHash = scryptSync(payload.password, salt, 64);
        if (!user || !timingSafeEqual(submittedHash, expectedHash)) {
          recordFailure(request);
          sendJson(response, 401, { error: "Incorrect email or password." });
          return;
        }
        clearFailures(request);
        sendJson(response, 200, { user: safeUser(user) }, createSession(user, env));
        return;
      }

      if (path === "/api/account/logout" && request.method === "POST") {
        const token = getSessionToken(request);
        if (token) sessions.delete(token);
        sendJson(response, 200, { user: null }, {
          "Set-Cookie": `${SESSION_COOKIE}=; ${cookieOptions(env).replace(`Max-Age=${SESSION_LIFETIME_SECONDS}`, "Max-Age=0")}`,
        });
        return;
      }

      if (path === "/api/orders" && request.method === "GET") {
        const user = authenticate(request, response);
        if (!user) return;
        const store = await getStore();
        const orders = store.orders
          .filter((order) => order.userId === user.id)
          .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
        sendJson(response, 200, { orders });
        return;
      }

      if (path === "/api/orders" && request.method === "POST") {
        const user = authenticate(request, response);
        if (!user) return;
        await createOrder(request, response, user);
        return;
      }

      if (path.startsWith("/api/account/") || path === "/api/orders") {
        sendJson(response, 405, { error: "Method not allowed." }, {
          Allow: path.endsWith("/session") || path === "/api/orders" ? "GET, POST" : "POST",
        });
        return;
      }
      sendJson(response, 404, { error: "Not found." });
    } catch (error) {
      if (!response.headersSent) {
        sendJson(response, error.status || 500, {
          error: error.status ? error.message : "Could not complete the account request.",
        });
      }
      if (!error.status) console.error("Customer account API error:", error);
    }
  };
}
