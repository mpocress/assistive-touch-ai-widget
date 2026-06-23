import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(__dirname, "options.html"),
      output: {
        entryFileNames: "options.js",
        chunkFileNames: "options-[name].js",
        assetFileNames: (info) => {
          if (info.name?.endsWith(".css")) return "options.css";
          return "options-[name][extname]";
        },
      },
    },
    minify: true,
    sourcemap: false,
  },
});
