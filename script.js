const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Nav ao fazer scroll =====
const nav = document.querySelector(".nav");
// por cima da capa escura a barra é transparente; quando se chega ao texto passa a ter fundo de papel
const hero = document.querySelector(".hero");
const syncNav = () => nav.classList.toggle("scrolled", scrollY > hero.offsetHeight - nav.offsetHeight);
addEventListener("scroll", syncNav, { passive: true }); addEventListener("resize", syncNav); syncNav();

// ===== Reveal + contadores =====
const fmt = { format: n => new Intl.NumberFormat(window.i18n?.lang === "en" ? "en-GB" : "pt-PT").format(n) };
addEventListener("langchange", () => document.querySelectorAll("[data-count].done").forEach(el => { el.textContent = fmt.format(+el.dataset.count); }));
function count(el) {
  const end = +el.dataset.count, dur = 1600, t0 = performance.now();
  const step = t => {
    const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt.format(Math.round(end * e));
    if (p < 1) requestAnimationFrame(step); else el.classList.add("done");
  };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver(entries => {
  entries.forEach((en, i) => {
    if (!en.isIntersecting) return;
    en.target.style.transitionDelay = `${(i % 4) * 50}ms`;
    en.target.classList.add("in");
    en.target.querySelectorAll("[data-count]").forEach(count);
    io.unobserve(en.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

document.getElementById("ano").textContent = new Date().getFullYear();

// ===== Cartões abrem o planeta no 3D =====
document.querySelectorAll(".card[data-p]").forEach(card => {
  card.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    dispatchEvent(new CustomEvent("focus-planet", { detail: card.dataset.p }));
  });
});

// ===== Aviso de partes por preencher (desaparece quando já não houver .todo) =====
const todos = document.querySelectorAll(".todo");
if (todos.length) {
  const b = document.createElement("button");
  b.className = "todo-badge"; b.type = "button";
  b.textContent = `Faltam ${todos.length} partes por preencher`;
  let i = 0;
  b.addEventListener("click", () => { todos[i % todos.length].scrollIntoView({ behavior: "smooth", block: "center" }); i++; });
  document.body.appendChild(b);
}
