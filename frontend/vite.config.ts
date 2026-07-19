import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // Split large vendor libraries into their own chunks so no single
        // bundle exceeds the warning threshold and browser caching improves.
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          editor: [
            "@tiptap/react",
            "@tiptap/starter-kit",
            "@tiptap/extension-underline",
            "@tiptap/extension-placeholder",
          ],
          query: ["@tanstack/react-query"],
        },
      },
    },
  },
});
