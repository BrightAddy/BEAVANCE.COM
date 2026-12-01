const limits = { name: 100, email: 254, company: 180, need: 4000, budget: 120 };
const json = (value, status) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
export async function handleInquiry(request, save) {
  if (request.method !== "POST")
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "POST" },
    });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return json({ error: "Origin mismatch" }, 403);
  const type = request.headers.get("content-type") || "";
  if (!type.startsWith("application/x-www-form-urlencoded"))
    return json({ error: "Unsupported form format" }, 415);
  const maxBody = 64000;
  if (Number(request.headers.get("content-length")) > maxBody)
    return json({ error: "Form too large" }, 413);
  const reader = request.body?.getReader(),
    chunks = [];
  let size = 0;
  if (!reader) return json({ error: "Empty form" }, 400);
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBody) {
      await reader.cancel();
      return json({ error: "Form too large" }, 413);
    }
    chunks.push(value);
  }
  const data = new URLSearchParams(await new Blob(chunks).text());
  const wantsJson = request.headers.get("accept")?.includes("application/json");
  const success = () =>
    wantsJson
      ? json({ ok: true }, 200)
      : Response.redirect(new URL("/thanks/", request.url), 303);
  if (data.get("website")) return success();
  const values = {};
  for (const [key, limit] of Object.entries(limits)) {
    const v = (data.get(key) || "").trim();
    if ((key !== "budget" && !v) || v.length > limit)
      return json({ error: "Check the " + key + " field" }, 422);
    values[key] = v;
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) ||
    values.need.length < 10
  )
    return json({ error: "Check your email and project description" }, 422);
  const key = data.get("requestId");
  const id =
    key && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(key)
      ? key
      : crypto.randomUUID();
  try {
    await save({ id, created: new Date().toISOString(), ...values });
    return success();
  } catch {
    return json(
      {
        error:
          "We could not save the inquiry. Please retry or contact Beavance directly.",
      },
      503,
    );
  }
}
export const insert =
  "INSERT INTO inquiries (id,created,name,email,company,need,budget) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING";
export const args = (r) => [
  r.id,
  r.created,
  r.name,
  r.email,
  r.company,
  r.need,
  r.budget,
];
