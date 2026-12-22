const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}

function authorized(request, secret) {
  const supplied = request.headers.get("x-radio-backend-token") || "";
  let mismatch = supplied.length ^ secret.length;
  const maxLength = Math.max(supplied.length, secret.length);
  for (let i = 0; i < maxLength; i++) mismatch |= (supplied.charCodeAt(i) || 0) ^ (secret.charCodeAt(i) || 0);
  return mismatch === 0 && Boolean(secret);
}

function validSvg(svg) {
  const lower = svg.toLowerCase();
  return lower.includes("<svg") && !lower.includes("<script") && !lower.includes("<foreignobject") &&
    !lower.includes("<iframe") && !lower.includes("<object") && !lower.includes("<embed");
}

async function proxySupabase(request, env, url) {
  const base = new URL(env.SUPABASE_URL);
  const target = new URL(url.pathname.replace(/^\/supabase/, "") + url.search, base);
  if (target.origin !== base.origin) return json({ error: "Invalid upstream URL" }, 400);
  const headers = new Headers(request.headers);
  headers.delete("x-radio-backend-token");
  headers.set("apikey", env.SUPABASE_SERVICE_ROLE_KEY);
  headers.set("authorization", "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY);
  headers.delete("host");
  const method = request.method.toUpperCase();
  const init = { method, headers, redirect: "manual" };
  if (method !== "GET" && method !== "HEAD") init.body = request.body;
  return fetch(new Request(target, init));
}

async function initializePaystack(request, env) {
  const input = await request.json().catch(() => null);
  if (!input) return json({ error: "Invalid payment request" }, 400);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const amount = Number(input.amount);
  const reference = typeof input.reference === "string" ? input.reference : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isSafeInteger(amount) || amount < 100 ||
      input.currency !== "KES" || (reference && !/^RIENG-[a-f0-9-]{20,100}$/i.test(reference))) {
    return json({ error: "Invalid payment details" }, 400);
  }
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { authorization: "Bearer " + env.PAYSTACK_SECRET_KEY, "content-type": "application/json" },
    body: JSON.stringify(input)
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.status) return json(payload || { error: "Paystack initialization failed" }, response.status || 502);
  return json(payload);
}

async function verifyPaystack(reference, env) {
  if (!/^RIENG-[a-f0-9-]{20,100}$/i.test(reference)) return json({ error: "Invalid payment reference" }, 400);
  const response = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
    headers: { authorization: "Bearer " + env.PAYSTACK_SECRET_KEY }
  });
  const payload = await response.json().catch(() => null);
  return json(payload || { error: "Paystack verification failed" }, response.status || 502);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const file = url.pathname.split("/")[2] || "";
    const id = file.endsWith(".svg") ? file.slice(0, -4).toLowerCase() : "";

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "RIENG backend",
        configured: {
          radioBackendToken: Boolean(env.RADIO_BACKEND_TOKEN),
          supabaseUrl: Boolean(env.SUPABASE_URL),
          supabaseServiceRole: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
          paystackSecret: Boolean(env.PAYSTACK_SECRET_KEY),
          qrStorage: Boolean(env.TICKET_QR)
        }
      });
    }

    if (url.pathname.startsWith("/image/") && request.method === "GET" && UUID.test(id)) {
      const object = await env.TICKET_QR.get("tickets/" + id + ".svg");
      if (!object) return json({ error: "Not found" }, 404);
      return new Response(object.body, { headers: {
        "content-type": "image/svg+xml; charset=utf-8", "cache-control": "private, no-store, max-age=0",
        "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "content-disposition": "inline"
      }});
    }

    if (!authorized(request, env.RADIO_BACKEND_TOKEN)) return json({ error: "Unauthorized" }, 401);

    if (url.pathname.startsWith("/upload/") && request.method === "POST") {
      if (!UUID.test(id)) return json({ error: "Invalid ticket identifier" }, 400);
      if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("image/svg+xml")) return json({ error: "SVG required" }, 415);
      const size = Number(request.headers.get("content-length") || "0");
      if (size > 120000) return json({ error: "QR image too large" }, 413);
      const data = await request.arrayBuffer();
      if (!data.byteLength || data.byteLength > 120000) return json({ error: "Invalid SVG size" }, 413);
      if (!validSvg(new TextDecoder().decode(data))) return json({ error: "Invalid SVG" }, 400);
      await env.TICKET_QR.put("tickets/" + id + ".svg", data, {
        httpMetadata: { contentType: "image/svg+xml; charset=utf-8", cacheControl: "private, no-store, max-age=0" },
        customMetadata: { ticketId: id, createdAt: new Date().toISOString() }
      });
      return json({ ok: true }, 201);
    }

    if (url.pathname === "/paystack/initialize" && request.method === "POST") return initializePaystack(request, env);
    const verify = url.pathname.match(/^\/paystack\/verify\/([^/]+)$/);
    if (verify && request.method === "GET") return verifyPaystack(decodeURIComponent(verify[1]), env);
    if (url.pathname.startsWith("/supabase/rest/v1/") || url.pathname === "/supabase/rest/v1") return proxySupabase(request, env, url);

    return json({ error: "Not found" }, 404);
  }
};
