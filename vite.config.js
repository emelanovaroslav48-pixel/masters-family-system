import { defineConfig } from "vite";

export default defineConfig({
  base: "/masters-family-system/",
  server: { host: "0.0.0.0" },
  build: { outDir: "dist" }
});
