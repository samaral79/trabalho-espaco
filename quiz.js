// ===== Quiz =====
// Para acrescentar uma pergunta, copia um bloco { ... } e muda o texto.
// "certa" é o número da resposta certa, a contar do 0 (0 = primeira, 1 = segunda...).
const PERGUNTAS = [
  { pergunta: "Qual é o maior planeta do Sistema Solar?",
    respostas: ["Saturno", "Júpiter", "Terra", "Neptuno"], certa: 1,
    porque: "Júpiter é tão grande que caberiam lá dentro cerca de 1 300 Terras." },
  { pergunta: "Em que ano Plutão deixou de ser considerado um planeta?",
    respostas: ["1930", "1990", "2006", "2015"], certa: 2,
    porque: "Em 2006 passou a ser um planeta anão." },
  { pergunta: "Quantas luas tem Marte?",
    respostas: ["Nenhuma", "Uma", "Duas", "Dezasseis"], certa: 2,
    porque: "Marte tem duas luas pequenas: Fobos e Deimos." },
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
