import { handleInquiry, insert, args } from "./inquiry.mjs";
// Replaced at build time with Astro's pre-rendered files. No client-side app boot is required.
const assets = __BEAVANCE_FILES__;
export default {
  async fetch(request, env) {
    let path = new URL(request.url).pathname;
    if (path === "/api/inquiry")
      return handleInquiry(request, (r) =>
        env.DB.prepare(insert)
          .bind(...args(r))
          .run(),
      );
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    if (path.endsWith("/")) path += "index.html";
    const asset = assets[path];
    if (!Array.isArray(asset))
      return new Response("Page not found", { status: 404 });
    const [type, data] = asset;
    const headers = {
      "Content-Type": type,
      "Cache-Control": path.startsWith("/_astro/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    };
    if (request.method === "HEAD") return new Response(null, { headers });
    return new Response(
      Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
      { headers },
    );
  },
};
