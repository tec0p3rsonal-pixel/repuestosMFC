// API única: login/logout/sesión, contenido del sitio e imágenes (Netlify Blobs).
import { getStore } from "@netlify/blobs";
import { purgeCache } from "@netlify/functions";
import crypto from "node:crypto";

export const config = { path: "/api/*" };

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

const sign = p => crypto.createHmac("sha256", process.env.AUTH_SECRET).update(p).digest("base64url");
const same = (a, b) => {
  const h = x => crypto.createHash("sha256").update(String(x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};

function session(req) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)mfc_session=([^;]+)/);
  if (!m) return null;
  const [p, sig] = m[1].split(".");
  if (!p || !sig || !same(sig, sign(p))) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    return d.exp > Date.now() ? d : null;
  } catch { return null; }
}

const IMG_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
const CDN = "public, s-maxage=31536000, durable";

export default async (req) => {
  const path = new URL(req.url).pathname.replace(/^\/api\//, "").replace(/\/$/, "");
  const m = req.method;
  const content = getStore("mfc-content");
  const images = getStore("mfc-images");

  // ---------- Públicos ----------
  if (path === "content" && m === "GET") {
    const data = await content.get("site", { type: "text" });
    return new Response(data || "null", { headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=60",
      "Netlify-Cache-Tag": "mfc-content"
    } });
  }
  if (path.startsWith("img/") && m === "GET") {
    const key = path.slice(4);
    if (!/^[a-f0-9]{32}$/.test(key)) return json({ error: "No encontrada" }, 404);
    const r = await images.getWithMetadata(key, { type: "arrayBuffer" });
    if (!r) return json({ error: "No encontrada" }, 404);
    return new Response(r.data, { headers: {
      "Content-Type": r.metadata?.type || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Netlify-CDN-Cache-Control": CDN,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    } });
  }

  // ---------- Autenticación ----------
  const { ADMIN_USER, ADMIN_PASSWORD, AUTH_SECRET } = process.env;
  if (!ADMIN_USER || !ADMIN_PASSWORD || !AUTH_SECRET || AUTH_SECRET.length < 16)
    return json({ error: "Configurá ADMIN_USER, ADMIN_PASSWORD y AUTH_SECRET (mínimo 16 caracteres) en Netlify." }, 500);

  if (path === "login" && m === "POST") {
    const b = await req.json().catch(() => ({}));
    await new Promise(r => setTimeout(r, 500)); // frena fuerza bruta
    const okUser = same(b.user ?? "", ADMIN_USER), okPass = same(b.password ?? "", ADMIN_PASSWORD);
    if (!(okUser && okPass)) return json({ error: "Usuario o contraseña incorrectos" }, 401);
    const p = Buffer.from(JSON.stringify({ u: ADMIN_USER, exp: Date.now() + 8 * 3600e3 })).toString("base64url");
    return json({ ok: true }, 200, { "Set-Cookie": `mfc_session=${p}.${sign(p)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800` });
  }
  if (path === "logout" && m === "POST")
    return json({ ok: true }, 200, { "Set-Cookie": "mfc_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" });

  const user = session(req);
  if (path === "me" && m === "GET") return user ? json({ ok: true, user: user.u }) : json({ error: "Sin sesión" }, 401);
  if (!user) return json({ error: "Sesión vencida. Volvé a iniciar sesión." }, 401);

  // ---------- Solo admin ----------
  if (path === "content" && (m === "PUT" || m === "DELETE")) {
    if (m === "DELETE") await content.delete("site");
    else {
      const text = await req.text();
      if (text.length > 400000) return json({ error: "Contenido demasiado grande" }, 413);
      let d; try { d = JSON.parse(text); } catch { return json({ error: "JSON inválido" }, 400); }
      if (!d || typeof d !== "object" || Array.isArray(d)) return json({ error: "Formato inválido" }, 400);
      await content.set("site", JSON.stringify(d));
    }
    try { await purgeCache({ tags: ["mfc-content"] }); } catch { /* el caché vence solo en 1 h */ }
    return json({ ok: true });
  }
  if (path === "upload" && m === "POST") {
    const type = (req.headers.get("content-type") || "").split(";")[0];
    if (!IMG_TYPES.includes(type)) return json({ error: "Formato no permitido (JPG, PNG, WEBP o SVG)" }, 415);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 5 * 1024 * 1024) return json({ error: "La imagen supera 5 MB" }, 413);
    const key = crypto.randomBytes(16).toString("hex");
    await images.set(key, buf, { metadata: { type } });
    return json({ url: "/api/img/" + key });
  }
  return json({ error: "No encontrado" }, 404);
};
