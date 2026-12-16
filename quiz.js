// ===== Quiz =====
// Para acrescentar uma pergunta, copia um bloco { ... } e muda o texto.
// "certa" é o número da resposta certa, a contar do 0 (0 = primeira, 1 = segunda...).
const PERGUNTAS = [
  { pergunta: "Como se chama o risco de luz que um meteoroide faz ao entrar na atmosfera?",
    respostas: ["Cometa", "Meteoro", "Meteorito", "Asteroide"], certa: 1,
    porque: "É um meteoro, a que também chamamos estrela cadente. Só se chama meteorito se chegar ao chão." },
  { pergunta: "De onde vem a maior parte dos meteoritos?",
    respostas: ["Do Sol", "Da Lua", "Da cintura de asteroides", "De Saturno"], certa: 2,
    porque: "A maior parte são bocados de asteroides da cintura entre Marte e Júpiter." },
  { pergunta: "Qual destes tipos de meteorito é feito quase só de ferro e níquel?",
    respostas: ["Rochoso", "Metálico", "Misto", "Gelado"], certa: 1,
    porque: "Os metálicos são quase só ferro e níquel, por isso são muito pesados para o tamanho." },
];

(function () {
  const box = document.getElementById("quiz-box");
  if (!box) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let i = 0, pontos = 0;

  function mostrar() {
    if (i >= PERGUNTAS.length) {
      box.innerHTML = `<p class="quiz-n">Resultado</p><h3>Acertaste ${pontos} de ${PERGUNTAS.length}</h3>
        <button class="btn" type="button" data-de-novo>Tentar outra vez</button>`;
      box.querySelector("[data-de-novo]").addEventListener("click", () => { i = 0; pontos = 0; mostrar(); });
      return;
    }
    const q = PERGUNTAS[i];
    box.innerHTML = `<p class="quiz-n">Pergunta ${i + 1} de ${PERGUNTAS.length}</p><h3>${esc(q.pergunta)}</h3>
      <div class="quiz-opcoes">${q.respostas.map((r, n) => `<button type="button" data-n="${n}">${esc(r)}</button>`).join("")}</div>
      <p class="quiz-porque" hidden></p>`;
    box.querySelectorAll(".quiz-opcoes button").forEach(b => b.addEventListener("click", () => responder(+b.dataset.n)));
  }

  function responder(n) {
    const q = PERGUNTAS[i];
    box.querySelectorAll(".quiz-opcoes button").forEach(b => {
      b.disabled = true;
      if (+b.dataset.n === q.certa) b.classList.add("certa");
      else if (+b.dataset.n === n) b.classList.add("errada");
    });
    if (n === q.certa) pontos++;
    const p = box.querySelector(".quiz-porque");
    p.hidden = false;
    p.innerHTML = `<span><b>${n === q.certa ? "Certo." : "Não é essa."}</b> ${esc(q.porque || "")}</span>
      <button class="btn btn-sm" type="button" data-seguinte>${i + 1 < PERGUNTAS.length ? "Seguinte" : "Ver resultado"}</button>`;
    p.querySelector("[data-seguinte]").addEventListener("click", () => { i++; mostrar(); });
  }

  mostrar();
})();
