import { defineConfig } from "vite";

// Relative base so the same build works on GitHub Pages (/Kaname-/) and inside the Android app.
export default defineConfig({
  base: "./",
  build: { outDir: "dist", assetsInlineLimit: 0 }
});
