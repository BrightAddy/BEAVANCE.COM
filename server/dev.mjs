import { mkdirSync, readFileSync } from "node:fs";
import { handleInquiry, insert, args } from "./inquiry.mjs";
let db;
async function save(record) {
  if (!db) {
    const { DatabaseSync } = await import("node:sqlite");
    mkdirSync(".sites-runtime", { recursive: true });
    db = new DatabaseSync(".sites-runtime/local-inquiries.sqlite");
    if (
      !db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='inquiries'",
        )
        .get()
    )
      db.exec(
        readFileSync(
          new URL("../drizzle/0000_legal_thing.sql", import.meta.url),
          "utf8",
        ),
      );
  }
  db.prepare(insert).run(...args(record));
}
function middleware(req, res, next) {
  if (req.url?.split("?")[0] !== "/api/inquiry") return next();
  (async () => {
    const proto = req.socket.encrypted ? "https" : "http";
    const origin = proto + "://" + (req.headers.host || "localhost");
    const request = new Request(origin + "/api/inquiry", {
      method: req.method,
      headers: req.headers,
      body: req.method === "POST" ? req : undefined,
      duplex: "half",
    });
    const result = await handleInquiry(request, save);
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(await result.text());
  })().catch(() => {
    res.statusCode = 500;
    res.end("Unable to process form.");
  });
}
export function inquiryPlugin() {
  return {
    name: "beavance-dev-inquiries",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
