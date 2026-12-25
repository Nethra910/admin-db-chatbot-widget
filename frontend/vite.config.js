import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // read by Vite only, not bundled

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Local use only: anyone who can open this dev server acts as admin.
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8000",
          rewrite: (path) => path.replace(/^\/api/, ""),
          headers: { "X-API-Key": env.ADMIN_API_KEY ?? "" },
        },
      },
    },
  };
});
