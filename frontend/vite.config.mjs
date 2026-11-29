import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      proxy: { "/api": env.DEV_API_ORIGIN || "http://127.0.0.1:4100" },
    },
    test: { environment: "jsdom", include: ["test/**/*.test.tsx"] },
  };
});
