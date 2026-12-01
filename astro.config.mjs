import { defineConfig } from "astro/config";
import tailwind from "@tailwindcss/vite";
import { inquiryPlugin } from "./server/dev.mjs";
export default defineConfig({
  site:
    process.env.SITE_URL ||
    process.env.URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    "https://beavance.com",
  output: "static",
  outDir: "./dist/client",
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwind(), inquiryPlugin()],
    server: { allowedHosts: true },
  },
});
