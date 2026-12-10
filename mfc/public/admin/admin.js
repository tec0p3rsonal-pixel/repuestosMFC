const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null));
  return e;
};
const $ = s => document.querySelector(s);
const TABS = ["Textos", "Contacto y redes", "Imágenes", "Catálogo"];
const GROUPS = { menu: "Menú", inicio: "Inicio", enfoque: "Panel de enfoque", estadisticas: "Estadísticas", catalogo: "Catálogo (encabezado)", servicio: "Servicio", contacto: "Botón de contacto", pie: "Pie de página" };
const IMG_LABELS = { logo: "Logo (encabezado y pie)", hero: "Imagen principal del inicio", focus: "Imagen del panel negro", building: "Imagen del cierre" };
const SET_FIELDS = [
  ["phone", "Teléfono de WhatsApp (solo números, con código de país. Ej: 5491134495232)"],
  ["phoneLabel", "Teléfono visible en el pie (texto)"],
  ["waMsg", "Mensaje de WhatsApp de los botones generales"],
  ["waProductMsg", "Mensaje de WhatsApp por producto (usá {producto} y {precio})"],
  ["instagram", "Enlace de Instagram"],
  ["mercadolibre", "Enlace de tu tienda de Mercado Libre"],
  ["currency", "Moneda que se muestra junto al precio (ej: ARS)"]
];
let S, tab = 0;
const pv = u => /^img\//.test(u || "") ? "/" + u : u;
const msg = (t, err) => { const m = $("#msg"); m.textContent = t; m.style.color = err ? "#ff8a80" : "var(--acc)"; clearTimeout(msg.t); msg.t = setTimeout(() => m.textContent = "", 4000); };

async function api(path, opt = {}) {
  const r = await fetch("/api/" + path, { credentials: "same-origin", ...opt });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "login" && path !== "me") show("login");
  if (!r.ok) throw new Error(d.error || "Error " + r.status);
  return d;
}
const show = w => { $("#login").hidden = w !== "login"; $("#panel").hidden = w !== "panel"; };

async function load() {
  const html = await (await fetch("/index.html")).text();
  const base = MFC.readDefaults(new DOMParser().parseFromString(html, "text/html"));
  const saved = await fetch("/api/content", { cache: "no-store" }).then(r => r.json()).catch(() => null);
  S = MFC.merge(base, saved);
}

// ---- Campos ----
const field = (label, val, on, area) => {
  const i = h(area ? "textarea" : "input", { value: area ? null : val ?? "" });
  if (area) i.value = val ?? "";
  i.addEventListener("input", () => on(i.value));
  return h("label", {}, label, i);
};
async function shrink(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise(r => c.toBlob(r, type, .86));
}
async function upload(file) {
  let body = file, type = file.type;
  if (type !== "image/svg+xml") { if (!/^image\/(jpeg|png|webp)$/.test(type)) throw new Error("Formato no permitido (JPG, PNG, WEBP o SVG)"); body = await shrink(file); type = body.type; }
  return (await api("upload", { method: "POST", headers: { "Content-Type": type }, body })).url;
}
function imageField(label, get, set) {
  const pic = h("img", { src: pv(get()), alt: "" });
  const url = h("input", { value: get(), placeholder: "https://… o subí un archivo" });
  const apply = v => { set(v); url.value = v; pic.src = pv(v); };
  url.addEventListener("input", () => { set(url.value); pic.src = pv(url.value); });
  const file = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/svg+xml", onchange: async () => {
    if (!file.files[0]) return;
    msg("Subiendo imagen…");
    try { apply(await upload(file.files[0])); msg("Imagen subida. Recordá guardar."); } catch (e) { msg(e.message, true); }
    file.value = "";
  } });
  return h("div", { class: "imgf" }, h("span", { class: "hint" }, label), pic, url, file);
}

// ---- Pestañas ----
function viewTextos() {
  const by = {};
  Object.keys(S.t).forEach(k => (by[k.split(".")[0]] ||= []).push(k));
  return Object.entries(by).map(([g, keys]) => h("div", {}, h("h2", {}, GROUPS[g] || g),
    h("div", { class: "grid" }, keys.map(k => {
      const name = k.split(".")[1].replace(/-/g, " "), long = /\n/.test(S.t[k]) || S.t[k].length > 50;
      return h("div", { class: "box" }, field(name[0].toUpperCase() + name.slice(1), S.t[k], v => S.t[k] = v, long));
    }))));
}
const viewContacto = () => [h("h2", {}, "Contacto y redes sociales"), h("div", { class: "grid" },
  SET_FIELDS.map(([k, l]) => h("div", { class: "box" }, field(l, S.settings[k], v => S.settings[k] = v, k.endsWith("Msg"))))),
  h("p", { class: "hint" }, "Estos datos se usan en todos los botones y íconos del sitio (WhatsApp, Instagram y Mercado Libre).")];
const viewImagenes = () => [h("h2", {}, "Imágenes del sitio"), h("div", { class: "grid" },
  Object.keys(S.img).map(k => h("div", { class: "box" }, imageField(IMG_LABELS[k] || k, () => S.img[k], v => S.img[k] = v))))];

function viewCatalogo() {
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= S.products.length) return; [S.products[i], S.products[j]] = [S.products[j], S.products[i]]; draw(); };
  return [h("h2", {}, "Productos (" + S.products.length + ")"),
    h("div", { class: "row" }, h("button", { class: "btn pri", onclick: () => { S.products.push({ ...MFC.P(0, "Nuevo producto", "Descripción del producto", 0), id: "p" + Date.now(), img: "img/producto-1.svg" }); draw(); scrollTo(0, document.body.scrollHeight); } }, "+ Agregar producto")),
    h("div", { class: "grid", style: "margin-top:1rem" }, S.products.map((p, i) => h("div", { class: "box" },
      h("b", {}, `#${i + 1} ${p.nombre || ""}`),
      field("Nombre", p.nombre, v => p.nombre = v),
      field("Descripción", p.desc, v => p.desc = v, true),
      field("Precio (número, o texto como 'Consultar')", p.precio, v => p.precio = v),
      imageField("Imagen", () => p.img, v => p.img = v),
      field("Texto del botón de WhatsApp", p.waLabel, v => p.waLabel = v),
      field("Enlace de WhatsApp (vacío = automático con tu teléfono)", p.waLink, v => p.waLink = v),
      field("Texto del botón de Mercado Libre", p.mlLabel, v => p.mlLabel = v),
      field("Enlace de Mercado Libre (vacío = tu tienda)", p.mlLink, v => p.mlLink = v),
      h("div", { class: "row" },
        h("button", { class: "btn", onclick: () => move(i, -1) }, "↑ Subir"),
        h("button", { class: "btn", onclick: () => move(i, 1) }, "↓ Bajar"),
        h("button", { class: "btn del", onclick: () => { if (confirm(`¿Eliminar "${p.nombre}"?`)) { S.products.splice(i, 1); draw(); } } }, "Eliminar")))))];
}

function draw() {
  const y = scrollY;
  $("#tabs").replaceChildren(...TABS.map((t, i) => h("button", { class: i === tab ? "on" : "", onclick: () => { tab = i; draw(); scrollTo(0, 0); } }, t)));
  $("#view").replaceChildren(...[viewTextos, viewContacto, viewImagenes, viewCatalogo][tab]().flat());
  scrollTo(0, y);
}

// ---- Acciones ----
$("#lf").addEventListener("submit", async e => {
  e.preventDefault(); $("#le").textContent = "";
  try {
    await api("login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user: $("#u").value, password: $("#p").value }) });
    $("#p").value = ""; await load(); draw(); show("panel");
  } catch (err) { $("#le").textContent = err.message; }
});
$("#save").addEventListener("click", async () => {
  try {
    await api("content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(S) });
    msg("Cambios guardados ✓");
  } catch (e) { msg(e.message, true); }
});
$("#out").addEventListener("click", async () => { await api("logout", { method: "POST" }).catch(() => {}); show("login"); });

(async () => {
  try { await api("me"); await load(); draw(); show("panel"); } catch { show("login"); }
})();
