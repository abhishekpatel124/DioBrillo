import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import adminAuthPlugin from "./src/server/adminAuth.js";

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), "") };
  return {
    plugins: [react(), adminAuthPlugin(env)],
  };
});
