import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [tailwindcss()],
  /* Evita SPA fallback devolver index.html (200) para .jpg/.webp faltando. */
  appType: "mpa",
  server: {
    host: "0.0.0.0",
    port: 4731,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4731,
    strictPort: true,
    allowedHosts: true,
  },
});
