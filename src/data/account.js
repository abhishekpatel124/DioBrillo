async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

export function getCurrentUser() {
  return requestJson("/api/account/session");
}

export function signIn(email, password) {
  return requestJson("/api/account/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function registerAccount(name, email, password) {
  return requestJson("/api/account/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export function signOut() {
  return requestJson("/api/account/logout", { method: "POST" });
}

export function getOrders() {
  return requestJson("/api/orders");
}

export function placeOrder(items) {
  return requestJson("/api/orders", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}
