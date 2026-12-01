import { defineConfig } from "astro/config";
import tailwind from "@tailwindcss/vite";
import { inquiryPlugin } from "./server/dev.mjs";
export default defineConfig({
  site:
    process.env.SITE_URL ||
    process.env.URL ||
    "https://beavance.com",
  output: "static",
  outDir: "./dist/client",
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwind(), inquiryPlugin()],
    server: { allowedHosts: true },
  },
});
