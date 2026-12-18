// ===== Quiz no projetor =====
// Perguntas em perguntas-projetor.js. Quem apresenta clica na resposta que a turma escolher.
(function () {
  const palco = document.getElementById("palco");
  const abrir = document.getElementById("palco-abrir");
  // Usa as perguntas do perguntas-projetor.js; se esse ficheiro faltar, usa as do quiz normal.
  const PERGUNTAS = typeof PERGUNTAS_PROJETOR !== "undefined" ? PERGUNTAS_PROJETOR
    : typeof window.PERGUNTAS_QUIZ !== "undefined" ? window.PERGUNTAS_QUIZ : null;
  const TITULO = typeof TITULO_PROJETOR !== "undefined" ? TITULO_PROJETOR : "Meteoritos";
  if (!palco || !abrir || !PERGUNTAS) return;
  const corpo = document.getElementById("palco-corpo");
  const contador = document.getElementById("palco-n");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETRAS = ["A", "B", "C", "D"];
  let i = 0, respondida = false;
  const pontos = [0, 0];

  function desenharPontos() {
    pontos.forEach((p, n) => { document.getElementById("pontos-" + n).textContent = p; });
  }

  function inicio() {
    i = 0; respondida = false; pontos[0] = pontos[1] = 0; desenharPontos();
    contador.textContent = `${PERGUNTAS.length} perguntas`;
    corpo.innerHTML = `<div class="palco-centro">
        <p class="palco-pre">Quiz da turma</p>
        <h2 class="palco-titulo">${esc(TITULO)}</h2>
        <button class="btn palco-btn" type="button" data-seguinte>Começar</button>
      </div>`;
    corpo.querySelector("[data-seguinte]").addEventListener("click", () => mostrar());
  }

  function mostrar() {
    if (i >= PERGUNTAS.length) return fim();
    respondida = false;
    const q = PERGUNTAS[i];
    contador.textContent = `Pergunta ${i + 1} de ${PERGUNTAS.length}`;
    corpo.innerHTML = `<h2 class="palco-pergunta">${esc(q.pergunta)}</h2>
      <div class="palco-opcoes">${q.respostas.map((r, n) =>
        `<button type="button" class="op-${n}" data-n="${n}"><span class="letra">${LETRAS[n]}</span><span>${esc(r)}</span></button>`).join("")}</div>
      <div class="palco-porque" hidden></div>`;
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => b.addEventListener("click", () => responder(+b.dataset.n)));
  }

  function responder(n) {
    if (respondida) return;
    respondida = true;
    const q = PERGUNTAS[i];
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => {
      const k = +b.dataset.n;
      b.disabled = true;
      if (k === q.certa) b.classList.add("certa");
      else b.classList.add(k === n ? "errada" : "apagada");
    });
    const p = corpo.querySelector(".palco-porque");
    p.hidden = false;
    p.innerHTML = `<p><b>${n === q.certa ? "Certo!" : "A certa era " + LETRAS[q.certa] + "."}</b> ${esc(q.porque || "")}</p>
      <button class="btn palco-btn" type="button" data-seguinte>${i + 1 < PERGUNTAS.length ? "Seguinte" : "Ver o fim"}</button>`;
    p.querySelector("[data-seguinte]").addEventListener("click", seguinte);
    p.querySelector("[data-seguinte]").focus();
  }

  function seguinte() { i++; mostrar(); }

  function fim() {
    contador.textContent = "Fim";
    const [a, b] = pontos;
    const jogaram = a + b > 0;
    const vencedor = !jogaram ? "" : a === b ? "Empate!" : `Ganhou a equipa ${a > b ? "A" : "B"}!`;
    corpo.innerHTML = `<div class="palco-centro">
        <p class="palco-pre">Acabou o quiz</p>
        <h2 class="palco-titulo">${jogaram ? vencedor : "Obrigado!"}</h2>
        ${jogaram ? `<p class="palco-placar">Equipa A: ${a} · Equipa B: ${b}</p>` : ""}
        <button class="btn palco-btn" type="button" data-de-novo>Jogar outra vez</button>
      </div>`;
    corpo.querySelector("[data-de-novo]").addEventListener("click", inicio);
  }

  palco.querySelectorAll("[data-eq]").forEach(b => b.addEventListener("click", () => {
    const n = +b.dataset.eq;
    pontos[n] = Math.max(0, pontos[n] + +b.dataset.d);
    desenharPontos();
    b.blur(); // para o Enter continuar a avançar depois de dar um ponto
  }));

  function fechar() {
    palco.hidden = true;
    document.body.classList.remove("palco-aberto");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    abrir.focus();
  }

  abrir.addEventListener("click", () => {
    palco.hidden = false;
    document.body.classList.add("palco-aberto");
    inicio();
    if (palco.requestFullscreen) palco.requestFullscreen().catch(() => {});
    corpo.querySelector("button")?.focus();
  });
  document.getElementById("palco-fechar").addEventListener("click", fechar);
  // Se sair do ecrã inteiro com Esc, fecha o quiz também.
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !palco.hidden) fechar(); });

  document.addEventListener("keydown", e => {
    if (palco.hidden) return;
    if (e.key === "Escape" && !document.fullscreenElement) return fechar();
    const n = "1234".indexOf(e.key);
    if (n >= 0 && !respondida && corpo.querySelector(".palco-opcoes")) { e.preventDefault(); return responder(n); }
    if (e.key === "Enter" || e.key === "ArrowRight") {
      const b = corpo.querySelector("[data-seguinte], [data-de-novo]");
      const foco = document.activeElement;
      // Avança, a não ser que o foco esteja noutro botão (por exemplo, nos pontos das equipas).
      if (b && (foco === b || !foco || !foco.closest("button"))) { e.preventDefault(); b.click(); }
    }
  });
})();
