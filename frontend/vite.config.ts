import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Same /api path as in production (nginx), so the app never needs the backend URL
    proxy: { "/api": "http://localhost:8000" },
  },
});
