import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2020",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          charts: ["recharts"],
          forms: ["react-hook-form", "@hookform/resolvers", "zod"],
          calendar: ["react-day-picker", "date-fns"],
          // Carregados só quando o usuário exporta um relatório (import dinâmico)
          pdf: ["jspdf", "jspdf-autotable"],
          xlsx: ["xlsx"],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
});
