import { defineConfig } from "vite";
export default defineConfig({
  base: process.env.PAGES_BASE || "/",
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
