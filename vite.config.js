import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import adminAuthPlugin from "./src/server/adminAuth.js";
import { createAccountApi } from "./src/server/accountApi.js";

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), "") };
  const accountApi = createAccountApi(env);
  const accountApiPlugin = {
    name: "diosbrillo-customer-account-api",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url || "/", "http://localhost").pathname;
        if (path.startsWith("/api/account/") || path === "/api/orders") {
          void accountApi(request, response);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url || "/", "http://localhost").pathname;
        if (path.startsWith("/api/account/") || path === "/api/orders") {
          void accountApi(request, response);
          return;
        }
        next();
      });
    },
  };
  return {
    plugins: [react(), adminAuthPlugin(env), accountApiPlugin],
  };
});
