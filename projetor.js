// ===== Quiz no projetor =====
// Perguntas em perguntas-projetor.js. Quem apresenta clica na resposta que a turma escolher,
// ou liga os telemóveis (sala.js): os alunos entram com um código ou QR e respondem no telemóvel.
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
  const etiquetaSala = document.getElementById("palco-sala");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETRAS = ["A", "B", "C", "D"];
  const MAX_ALUNOS = 80;
  let i = 0, respondida = false;
  const pontos = [0, 0];

  // ----- Telemóveis -----
  // sala = null quando os telemóveis estão desligados.
  // alunos: id -> { nome, pontos }; respostas: id -> opção escolhida na pergunta atual.
  let sala = null;

  function linkAluno(codigo, servidor) {
    const u = new URL("aluno.html", location.href);
    u.search = "";
    u.hash = "";
    u.searchParams.set("sala", codigo);
    if (servidor) u.searchParams.set("s", servidor);
    return u.href;
  }

  function enviarEstado(estado) {
    if (!sala) return;
    sala.estado = estado;
    sala.cliente.publish(Sala.topico(sala.codigo, "estado"),
      JSON.stringify(Object.assign({ v: 1, titulo: TITULO, total: PERGUNTAS.length }, estado)), { retain: true, qos: 1 });
  }

  function recebeu(topico, msg) {
    if (!sala) return;
    const d = Sala.ler(msg);
    if (!d || typeof d.id !== "string" || !d.id || d.id.length > 40) return;
    const nome = String(d.nome || "").replace(/\s+/g, " ").trim().slice(0, 20) || "Aluno";
    let a = sala.alunos.get(d.id);
    if (!a) {
      if (sala.alunos.size >= MAX_ALUNOS) return;
      a = { nome, pontos: 0 };
      sala.alunos.set(d.id, a);
    } else a.nome = nome;
    // Quem entra (ou volta a entrar) recebe logo o estado atual, mesmo que o servidor não o tenha guardado.
    if (topico.endsWith("/entrar") && sala.estado && !sala.reenvio) {
      sala.reenvio = setTimeout(() => { if (sala) { sala.reenvio = null; enviarEstado(sala.estado); } }, 300);
    }
    if (topico.endsWith("/resp") && sala.estado?.fase === "pergunta" && d.n === i
        && Number.isInteger(d.r) && d.r >= 0 && d.r < PERGUNTAS[i].respostas.length) {
      sala.respostas.set(d.id, d.r); // pode mudar de ideias até revelar
    }
    atualizarSala();
  }

  function atualizarSala() {
    if (!sala) { etiquetaSala.hidden = true; return; }
    const n = sala.alunos.size;
    etiquetaSala.hidden = false;
    etiquetaSala.innerHTML = `Código <b>${esc(sala.codigo)}</b> · ${n} ${n === 1 ? "aluno" : "alunos"}`;
    const lista = corpo.querySelector("[data-alunos]");
    if (lista) {
      lista.innerHTML = n ? [...sala.alunos.values()].map(a => `<li>${esc(a.nome)}</li>`).join("")
        : `<li class="vazio">Ainda ninguém entrou</li>`;
    }
    const quantos = corpo.querySelector("[data-respostas]");
    if (quantos) quantos.textContent = `${sala.respostas.size} de ${n} já ${sala.respostas.size === 1 ? "respondeu" : "responderam"}`;
  }

  async function ligarTelemoveis() {
    corpo.innerHTML = `<div class="palco-centro"><p class="palco-pre">Telemóveis</p><h2 class="palco-pergunta">A abrir a sala…</h2></div>`;
    try {
      const [{ cliente, servidor }] = await Promise.all([Sala.ligarAoPrimeiro(), Sala.carregar("qrcode")]);
      if (palco.hidden) { cliente.end(true); return; } // fecharam o quiz entretanto
      sala = { cliente, servidor, codigo: Sala.novoCodigo(), alunos: new Map(), respostas: new Map(), estado: null };
      cliente.on("message", recebeu);
      cliente.subscribe([Sala.topico(sala.codigo, "entrar"), Sala.topico(sala.codigo, "resp")], { qos: 1 });
      inicio();
    } catch (e) {
      corpo.innerHTML = `<div class="palco-centro">
          <p class="palco-pre">Telemóveis</p>
          <h2 class="palco-pergunta">Não deu para ligar os telemóveis</h2>
          <p class="palco-placar">${esc(e.message)}</p>
          <button class="btn palco-btn" type="button" data-seguinte>Jogar sem telemóveis</button>
        </div>`;
      corpo.querySelector("[data-seguinte]").addEventListener("click", inicio);
      corpo.querySelector("[data-seguinte]").focus();
    }
  }

  function desligarTelemoveis() {
    if (!sala) return;
    const s = sala;
    sala = null;
    // Apaga o estado guardado no servidor, para a sala deixar de existir.
    s.cliente.publish(Sala.topico(s.codigo, "estado"), "", { retain: true, qos: 1 }, () => s.cliente.end());
    setTimeout(() => s.cliente.end(true), 1500);
    atualizarSala();
  }

  function qrSvg(texto) {
    const qr = qrcode(0, "M");
    qr.addData(texto);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: "QR para entrar no quiz" });
  }

  // ----- Ecrãs -----
  function desenharPontos() {
    pontos.forEach((p, n) => { document.getElementById("pontos-" + n).textContent = p; });
  }

  function inicio() {
    i = 0; respondida = false; pontos[0] = pontos[1] = 0; desenharPontos();
    contador.textContent = `${PERGUNTAS.length} perguntas`;
    if (sala) {
      sala.alunos.forEach(a => { a.pontos = 0; });
      sala.respostas.clear();
      enviarEstado({ fase: "espera" });
      const link = linkAluno(sala.codigo, sala.servidor);
      const local = location.protocol === "file:";
      corpo.innerHTML = `<div class="palco-entrar">
          <div class="palco-qr">${qrSvg(link)}</div>
          <div class="palco-entrar-txt">
            <p class="palco-pre">Responde no telemóvel</p>
            <p class="palco-passo">Lê o QR ou abre<br><b>${esc(link.split("?")[0].replace(/^https?:\/\//, ""))}</b></p>
            <p class="palco-passo">Código da sala</p>
            <p class="palco-codigo">${esc(sala.codigo)}</p>
            ${local ? `<p class="palco-aviso">Abriste a página a partir de um ficheiro. Para os telemóveis entrarem, abre-a pelo endereço do site.</p>` : ""}
            <ul class="palco-alunos" data-alunos></ul>
            <div class="palco-botoes">
              <button class="btn palco-btn" type="button" data-seguinte>Começar</button>
              <button class="btn btn-ghost palco-btn" type="button" data-sem-tel>Desligar telemóveis</button>
            </div>
          </div>
        </div>`;
      corpo.querySelector("[data-sem-tel]").addEventListener("click", () => { desligarTelemoveis(); inicio(); });
    } else {
      corpo.innerHTML = `<div class="palco-centro">
          <p class="palco-pre">Quiz da turma</p>
          <h2 class="palco-titulo">${esc(TITULO)}</h2>
          <div class="palco-botoes">
            <button class="btn palco-btn" type="button" data-seguinte>Começar</button>
            <button class="btn btn-ghost palco-btn" type="button" data-tel>Responder no telemóvel</button>
          </div>
        </div>`;
      corpo.querySelector("[data-tel]").addEventListener("click", ligarTelemoveis);
    }
    corpo.querySelector("[data-seguinte]").addEventListener("click", () => mostrar());
    atualizarSala();
  }

  function mostrar() {
    if (i >= PERGUNTAS.length) return fim();
    respondida = false;
    const q = PERGUNTAS[i];
    contador.textContent = `Pergunta ${i + 1} de ${PERGUNTAS.length}`;
    corpo.innerHTML = `<h2 class="palco-pergunta">${esc(q.pergunta)}</h2>
      <div class="palco-opcoes">${q.respostas.map((r, n) =>
        `<button type="button" class="op-${n}" data-n="${n}"><span class="letra">${LETRAS[n]}</span><span>${esc(r)}</span></button>`).join("")}</div>
      ${sala ? `<div class="palco-porque" data-espera><p data-respostas></p>
        <button class="btn palco-btn" type="button" data-revelar>Revelar resposta</button></div>` : ""}
      <div class="palco-porque" data-explica hidden></div>`;
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => b.addEventListener("click", () => responder(+b.dataset.n)));
    if (sala) {
      sala.respostas.clear();
      // A resposta certa não vai para os telemóveis antes de revelar.
      enviarEstado({ fase: "pergunta", n: i, pergunta: q.pergunta, respostas: q.respostas });
      corpo.querySelector("[data-revelar]").addEventListener("click", () => responder(null));
      atualizarSala();
    }
  }

  // n = opção que a turma escolheu no projetor, ou null quando só se revela (com telemóveis).
  function responder(n) {
    if (respondida) return;
    respondida = true;
    const q = PERGUNTAS[i];
    const votos = q.respostas.map(() => 0);
    if (sala) {
      sala.respostas.forEach((r, id) => {
        votos[r]++;
        if (r === q.certa) sala.alunos.get(id).pontos++;
      });
      enviarEstado({ fase: "revelada", n: i, pergunta: q.pergunta, respostas: q.respostas, certa: q.certa, porque: q.porque || "" });
      corpo.querySelector("[data-espera]")?.remove();
    }
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => {
      const k = +b.dataset.n;
      b.disabled = true;
      if (k === q.certa) b.classList.add("certa");
      else b.classList.add(k === n ? "errada" : "apagada");
      if (sala) b.insertAdjacentHTML("beforeend", `<span class="votos" title="Respostas nos telemóveis">${votos[k]}</span>`);
    });
    const p = corpo.querySelector("[data-explica]");
    p.hidden = false;
    let titulo = n === q.certa ? "Certo!" : "A certa era " + LETRAS[q.certa] + ".";
    if (sala && sala.respostas.size) titulo += ` Acertaram ${votos[q.certa]} de ${sala.respostas.size}.`;
    p.innerHTML = `<p><b>${esc(titulo)}</b> ${esc(q.porque || "")}</p>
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
    let tabela = "";
    if (sala && sala.alunos.size) {
      const lista = [...sala.alunos.values()].sort((x, y) => y.pontos - x.pontos);
      // Quem tem os mesmos pontos fica no mesmo lugar.
      const lugar = k => lista.findIndex(x => x.pontos === lista[k].pontos) + 1;
      tabela = `<ol class="palco-tabela">${lista.slice(0, 5).map((x, k) =>
        `<li><span>${lugar(k)}.º</span><b>${esc(x.nome)}</b><span>${x.pontos} ${x.pontos === 1 ? "ponto" : "pontos"}</span></li>`).join("")}</ol>
        ${lista.length > 5 ? `<p class="palco-passo">Os outros ${lista.length - 5} veem os pontos no telemóvel.</p>` : ""}`;
      enviarEstado({ fase: "fim", top: lista.slice(0, 5).map(x => ({ nome: x.nome, pontos: x.pontos })) });
    }
    corpo.innerHTML = `<div class="palco-centro">
        <p class="palco-pre">Acabou o quiz</p>
        <h2 class="palco-titulo">${jogaram ? vencedor : tabela ? "Pódio" : "Obrigado!"}</h2>
        ${jogaram ? `<p class="palco-placar">Equipa A: ${a} · Equipa B: ${b}</p>` : ""}
        ${tabela}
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
    desligarTelemoveis();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    abrir.focus();
  }

  function abrirPalco(comTelemoveis) {
    palco.hidden = false;
    document.body.classList.add("palco-aberto");
    inicio();
    if (palco.requestFullscreen) palco.requestFullscreen().catch(() => {});
    corpo.querySelector("button")?.focus();
    if (comTelemoveis && !sala) ligarTelemoveis();
  }
  abrir.addEventListener("click", () => abrirPalco(false));
  document.getElementById("palco-abrir-tel")?.addEventListener("click", () => abrirPalco(true));
  document.getElementById("palco-fechar").addEventListener("click", fechar);
  // Se sair do ecrã inteiro com Esc, fecha o quiz também.
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !palco.hidden) fechar(); });
  window.addEventListener("pagehide", desligarTelemoveis);

  document.addEventListener("keydown", e => {
    if (palco.hidden) return;
    if (e.key === "Escape" && !document.fullscreenElement) return fechar();
    const n = "1234".indexOf(e.key);
    if (n >= 0 && !respondida && corpo.querySelector(".palco-opcoes")) { e.preventDefault(); return responder(n); }
    if (e.key === "Enter" || e.key === "ArrowRight") {
      const b = corpo.querySelector("[data-seguinte], [data-de-novo], [data-revelar]");
      const foco = document.activeElement;
      // Avança, a não ser que o foco esteja noutro botão (por exemplo, nos pontos das equipas).
      if (b && (foco === b || !foco || !foco.closest("button"))) { e.preventDefault(); b.click(); }
    }
  });
})();
