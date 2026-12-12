import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // Keep the big libraries in their own files so the app code stays small and they are cached between releases.
        codeSplitting: {
          groups: [
            { name: "motion", test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/ },
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  // 5173 is used by the existing Nivora frontend, so SocietySphere gets its own port.
  server: {
    port: 5174,
    // The browser calls /api on this port and Vite forwards it to the Express backend, so there is no CORS to configure.
    proxy: { "/api": { target: process.env.VITE_PROXY_TARGET ?? "http://localhost:5000", changeOrigin: true } },
  },
});
