
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

const backendUrl = (
  process.env.BACKEND_URL ||
  "http://localhost:5001"
).replace(/\/+$/, "");

export default defineConfig({
  server: {
    port: 3000,
    strictPort: true,
  },

  plugins: [
    tsconfigPaths(),
    tanstackStart({
      server: {
        entry: "server",
      },
    }),
    nitro({
      routeRules: {
        "/api/**": {
          proxy: `${backendUrl}/api/**`,
        },
      },
    }),
    viteReact(),
    tailwindcss(),
  ],
});
