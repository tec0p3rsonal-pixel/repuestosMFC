/* Datos y utilidades compartidas entre el sitio y el panel /admin */
(function () {
  const SETTINGS = {
    phone: "5491134495232",
    phoneLabel: "+54 9 11 3449-5232",
    instagram: "https://www.instagram.com/tallermfc/",
    mercadolibre: "https://www.mercadolibre.com.ar/pagina/tallermfc",
    waMsg: "Hola! Quiero hacer una consulta.",
    waProductMsg: "Hola! Quiero consultar por: {producto} ({precio})",
    currency: "ARS"
  };
  const P = (id, nombre, desc, precio) => ({ id: "p" + id, nombre, desc, precio, img: `img/producto-${id}.svg`, waLabel: "WhatsApp", waLink: "", mlLabel: "Mercado Libre", mlLink: "" });
  const PRODUCTS = [
    P(1, "Carretel para desmalezadora", "Carretel de alta resistencia con carga rápida de hilo. Compatible con la mayoría de las desmalezadoras.", 8500),
    P(2, "Bobina de encendido", "Bobina original para motosierras y desmalezadoras a nafta. Chispa estable y arranque fácil.", 24900),
    P(3, "Cadena 18 pulgadas", "Cadena de corte para motosierra, paso 3/8 y alta durabilidad para uso profesional.", 32000),
    P(4, "Espada 18 pulgadas", "Espada de acero templado con guía reforzada. Ideal para trabajos de poda y leña.", 38500),
    P(5, "Filtro de aire", "Filtro de repuesto para cortadoras de césped y motores pequeños. Protege el motor del polvo.", 6900),
    P(6, "Bujía 2 tiempos", "Bujía para motores de 2 tiempos. Encendido rápido y menor consumo de combustible.", 4200),
    P(7, "Hilo de nylon 2.4 mm", "Rollo de hilo de nylon redondo de 2.4 mm para desmalezadoras. Corte limpio y resistente.", 5800),
    P(8, "Cuchilla 3 puntas", "Cuchilla de acero para desmalezadora, para maleza densa y pasto alto.", 11500),
    P(9, "Kit de protección", "Anteojos y protectores auditivos para trabajar con maquinaria de jardín con seguridad.", 17900)
  ];

  // Lee los textos e imágenes por defecto directamente del HTML (data-t / data-img)
  function readDefaults(doc) {
    const t = {}, img = {};
    doc.querySelectorAll("[data-t]").forEach(el => { t[el.dataset.t] = el.dataset.count !== undefined ? el.dataset.count : el.textContent.trim(); });
    doc.querySelectorAll("[data-img]").forEach(el => { img[el.dataset.img] = el.getAttribute("src"); });
    return { settings: { ...SETTINGS }, t, img, products: PRODUCTS.map(p => ({ ...p })) };
  }
  function merge(b, s) {
    s = s || {};
    const prods = Array.isArray(s.products) ? s.products.map(p => ({ ...P(0, "", "", ""), ...p })) : b.products;
    return { settings: { ...b.settings, ...s.settings }, t: { ...b.t, ...s.t }, img: { ...b.img, ...s.img }, products: prods };
  }
  const safeUrl = u => { u = String(u || "").trim(); return /^(https?:\/\/|\/|img\/|mailto:|tel:)/i.test(u) ? u : "#"; };
  function links(s) {
    const wa = m => "https://wa.me/" + String(s.phone).replace(/\D/g, "") + (m ? "?text=" + encodeURIComponent(m) : "");
    return { wa: wa(s.waMsg), ig: safeUrl(s.instagram), ml: safeUrl(s.mercadolibre), waFn: wa };
  }
  function apply(c) {
    document.querySelectorAll("[data-t]").forEach(el => {
      const v = c.t[el.dataset.t]; if (v == null) return;
      if (el.dataset.count !== undefined) { el.dataset.count = v; el.textContent = "0"; } else el.textContent = v;
    });
    document.querySelectorAll("[data-img]").forEach(el => { const v = c.img[el.dataset.img]; if (v) el.src = safeUrl(v); });
    const L = links(c.settings);
    document.querySelectorAll("[data-link]").forEach(a => { a.href = L[a.dataset.link]; });
    document.querySelectorAll("[data-phone]").forEach(el => { el.textContent = c.settings.phoneLabel; });
  }
  window.MFC = { SETTINGS, PRODUCTS, P, readDefaults, merge, safeUrl, links, apply };
})();
