import { defineConfig } from "astro/config";
import tailwind from "@tailwindcss/vite";
import { inquiryPlugin } from "./server/dev.mjs";
export default defineConfig({
  site:
    process.env.SITE_URL ||
    process.env.URL ||
    "https://beacon-advancement-studio.cubicbison16.chatgpt.site",
  output: "static",
  outDir: "./dist/client",
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwind(), inquiryPlugin()],
    server: { allowedHosts: true },
  },
});
