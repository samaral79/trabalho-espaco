// ===== Laboratório: quanto pesavas noutros mundos (vem do Órbita) =====
(function () {
  const L = () => (window.i18n?.lang === "en" ? "en" : "pt");
  const T = o => (typeof o === "object" ? o[L()] ?? o.pt : o);
  const loc = () => (L() === "en" ? "en-GB" : "pt-PT");
  const nf = (n, d = 0) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------------- Peso noutros mundos ----------------
  const G_EARTH = 9.81;
  const WORLDS = [
    { n: { pt: "Sol", en: "Sun" }, g: 274, c: "#ffb347", sun: true },
    { n: { pt: "Mercúrio", en: "Mercury" }, g: 3.7, c: "#c9c3bb" },
    { n: { pt: "Vénus", en: "Venus" }, g: 8.87, c: "#ffd58a" },
    { n: { pt: "Terra", en: "Earth" }, g: 9.81, c: "#6fc3ff", earth: true },
    { n: { pt: "Lua", en: "Moon" }, g: 1.62, c: "#d6d6d6" },
    { n: { pt: "Marte", en: "Mars" }, g: 3.71, c: "#ff8a5c" },
    { n: { pt: "Júpiter", en: "Jupiter" }, g: 24.79, c: "#f2d2a9" },
    { n: { pt: "Saturno", en: "Saturn" }, g: 10.44, c: "#f6e2b0" },
    { n: { pt: "Úrano", en: "Uranus" }, g: 8.69, c: "#b6f3f5" },
    { n: { pt: "Neptuno", en: "Neptune" }, g: 11.15, c: "#7aa2ff" },
    { n: { pt: "Plutão", en: "Pluto" }, g: .62, c: "#d9c2a0" },
    { n: { pt: "Titã", en: "Titan" }, g: 1.35, c: "#e0a34a" },
  ];
  const grid = document.getElementById("weigh-grid");
  const kg = document.getElementById("kg"), range = document.getElementById("kg-range");

  function renderWeights() {
    if (!grid) return;
    const m = Math.max(0, Math.min(500, +kg.value || 0));
    grid.innerHTML = WORLDS.map(w => {
      const weight = m * w.g / G_EARTH, jump = 40 * G_EARTH / w.g;
      const bar = Math.min(100, w.g / 24.79 * 100);
      const jumpTxt = w.sun
        ? T({ pt: "Não tem superfície onde saltar", en: "No surface to jump from" })
        : T({ pt: "Saltarias", en: "You'd jump" }) + " " + (jump >= 100 ? `${nf(jump / 100, 1)} m` : `${nf(jump)} cm`);
      return `<article class="weigh-card${w.sun ? " sun" : ""}${w.earth ? " earth" : ""}" style="--c:${w.c}">
        <header><i class="dot"></i><span>${esc(T(w.n))}</span><small>${nf(w.g, 2)} m/s²</small></header>
        <strong>${nf(weight, weight < 10 ? 1 : 0)} <em>kg</em></strong>
        <div class="weigh-bar"><span style="width:${bar}%"></span></div>
        <p>${esc(jumpTxt)}</p>
      </article>`;
    }).join("");
  }
  if (kg && range) {
    kg.addEventListener("input", () => { range.value = Math.min(150, Math.max(10, +kg.value || 10)); renderWeights(); });
    range.addEventListener("input", () => { kg.value = range.value; renderWeights(); });
    renderWeights();
  }

})();
