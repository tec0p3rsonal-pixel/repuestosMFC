const { merge, links, safeUrl, readDefaults, apply } = MFC;
const grid = document.getElementById("grid");
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const fmt = n => (n === "" || n == null) ? "" : isNaN(Number(n)) ? String(n) : "$" + Number(n).toLocaleString("es-AR");

// ====== SCROLL REVEAL ======
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("in"); io.unobserve(e.target);
}), { threshold: .15 });

// ====== CATÁLOGO ======
function renderProducts(c) {
  const s = c.settings, L = links(s);
  grid.innerHTML = c.products.map((p, i) => {
    const price = fmt(p.precio);
    const msg = s.waProductMsg.replace("{producto}", p.nombre).replace("{precio}", price);
    const wa = p.waLink ? safeUrl(p.waLink) : L.waFn(msg);
    const ml = p.mlLink ? safeUrl(p.mlLink) : L.ml;
    return `<article class="card reveal">
      <div class="c-top"><span>${String(i + 1).padStart(2, "0")}</span><svg class="plus"><use href="#i-plus"/></svg></div>
      <h3>${esc(p.nombre)}</h3>
      <p>${esc(p.desc)}</p>
      <div class="pic"><img src="${esc(safeUrl(p.img))}" alt="${esc(p.nombre)}" loading="lazy"></div>
      <div class="price">${esc(price)}${price && s.currency ? `<small>${esc(s.currency)}</small>` : ""}</div>
      <div class="actions">
        <a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> ${esc(p.waLabel)}</a>
        <a class="btn btn-ml" href="${esc(ml)}" target="_blank" rel="noopener"><svg><use href="#i-ml"/></svg> ${esc(p.mlLabel)}</a>
      </div>
    </article>`;
  }).join("");
  grid.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 3) * 90 + "ms"; io.observe(el); });
}

// ====== CONTENIDO EDITABLE (defaults del HTML + cambios guardados en Netlify Blobs) ======
const base = readDefaults(document);
renderProducts(merge(base, null));
fetch("/api/content").then(r => r.ok ? r.json() : null).catch(() => null).then(saved => {
  if (!saved) return;
  const c = merge(base, saved);
  apply(c); renderProducts(c);
});

// ====== CONTADORES ======
const counter = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target, raw = String(el.dataset.count), end = parseInt(raw) || 0, suf = raw.replace(/^\s*\d+/, "");
  const t0 = performance.now();
  const tick = t => {
    const k = Math.min((t - t0) / 1600, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  counter.unobserve(el);
}), { threshold: .6 });
document.querySelectorAll("[data-count]").forEach(el => counter.observe(el));

// ====== MENÚ MÓVIL ======
const burger = document.getElementById("burger"), menu = document.getElementById("menu");
burger.addEventListener("click", () => { const o = menu.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }));
