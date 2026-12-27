// ===== Quiz no projetor =====
// Perguntas em perguntas-projetor.js.
// Sem telemóveis: quem apresenta clica na resposta que a turma escolher (pontos das equipas à mão).
// Com telemóveis (sala.js), funciona como o Kahoot: aparece a pergunta, depois as opções com tempo,
// cada aluno responde no telemóvel e os pontos contam sozinhos (mais pontos para quem responde mais depressa).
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
  // Tempos do modo telemóvel (segundos). Cada pergunta pode ter o seu "tempo" em perguntas-projetor.js.
  const TEMPO_LEITURA = window.TEMPO_LEITURA ?? 5;
  const TEMPO_RESPOSTA = window.TEMPO_RESPOSTA ?? 20;
  // Pontos de uma resposta certa: 1000 logo no início, descem até quase zero ao fim de TEMPO_PONTOS segundos
  // (depois disso uma certa ainda vale PONTOS_MIN, para contar mais do que uma errada, que vale 0).
  const PONTOS_MAX = 1000;
  const PONTOS_MIN = 10;
  const TEMPO_PONTOS = window.TEMPO_PONTOS ?? 10;
  let i = 0, respondida = false;
  const pontos = [0, 0];

  // ----- Telemóveis -----
  // sala = null quando os telemóveis estão desligados.
  // alunos: id -> { nome, pontos, ganhou }; respostas: id -> { r, ms } da pergunta atual (só conta a primeira).
  let sala = null;
  let relogio = null; // temporizador da pergunta (leitura ou resposta)

  function pararRelogio() { if (relogio) { clearInterval(relogio); relogio = null; } }

  function linkAluno(codigo) {
    const u = new URL("aluno.html", location.href);
    u.search = "";
    u.hash = "";
    u.searchParams.set("sala", codigo);
    return u.href;
  }

  function enviarEstado(estado) {
    if (!sala) return;
    sala.estado = estado;
    const extra = { v: 1, titulo: TITULO, total: PERGUNTAS.length };
    // O tempo que falta vai sempre atualizado (quem entra a meio vê o relógio certo).
    if (estado.ate) extra.restam = Math.max(0, (estado.ate - performance.now()) / 1000);
    const { ate, ...publico } = estado;
    sala.cliente.publish(Sala.topico(sala.codigo, "estado"),
      JSON.stringify(Object.assign(extra, publico)), { retain: true, qos: 1 });
  }

  function recebeu(topico, msg) {
    if (!sala) return;
    const d = Sala.ler(msg);
    if (!d || typeof d.id !== "string" || !d.id || d.id.length > 40) return;
    const nome = String(d.nome || "").replace(/\s+/g, " ").trim().slice(0, 20) || "Aluno";
    let a = sala.alunos.get(d.id);
    if (!a) {
      if (sala.alunos.size >= MAX_ALUNOS) return;
      a = { nome, pontos: 0, ganhou: 0 };
      sala.alunos.set(d.id, a);
    } else a.nome = nome;
    // Quem entra (ou volta a entrar) recebe logo o estado atual, mesmo que o servidor não o tenha guardado.
    if (topico.endsWith("/entrar") && sala.estado && !sala.reenvio) {
      sala.reenvio = setTimeout(() => { if (sala) { sala.reenvio = null; enviarEstado(sala.estado); } }, 300);
    }
    // Depois do prazo já não conta, mesmo que a resposta certa ainda não esteja no ecrã.
    if (topico.endsWith("/resp") && sala.estado?.fase === "pergunta" && performance.now() < sala.estado.ate
        && d.n === i && !sala.respostas.has(d.id)
        && Number.isInteger(d.r) && d.r >= 0 && d.r < PERGUNTAS[i].respostas.length) {
      // O tempo conta-se aqui no projetor, a partir do momento em que as opções apareceram.
      sala.respostas.set(d.id, { r: d.r, ms: performance.now() - sala.inicioOpcoes });
    }
    atualizarSala();
    // Se toda a gente já respondeu, não é preciso esperar pelo fim do tempo.
    if (sala && sala.estado?.fase === "pergunta" && sala.alunos.size && sala.respostas.size >= sala.alunos.size) revelar();
  }

  function atualizarSala() {
    palco.classList.toggle("com-telemoveis", !!sala);
    if (!sala) { etiquetaSala.hidden = true; return; }
    const n = sala.alunos.size;
    etiquetaSala.hidden = false;
    etiquetaSala.innerHTML = `Código <b>${esc(sala.codigo)}</b> · ${n} ${n === 1 ? "aluno" : "alunos"}`;
    const lista = corpo.querySelector("[data-alunos]");
    if (lista) {
      // Só acrescenta os nomes novos, para cada um entrar com animação sem os outros piscarem.
      if (!n) lista.innerHTML = `<li class="vazio">Ainda ninguém entrou</li>`;
      else {
        lista.querySelector(".vazio")?.remove();
        const nomes = [...sala.alunos.values()].map(a => a.nome);
        const li = lista.children;
        nomes.forEach((nome, k) => {
          if (!li[k]) lista.insertAdjacentHTML("beforeend", `<li class="novo">${esc(nome)}</li>`);
          else if (li[k].textContent !== nome) li[k].textContent = nome;
        });
      }
    }
    const quantos = corpo.querySelector("[data-respostas]");
    if (quantos) quantos.textContent = `${sala.respostas.size} de ${n} ${sala.respostas.size === 1 ? "respondeu" : "responderam"}`;
  }

  async function ligarTelemoveis() {
    corpo.innerHTML = `<div class="palco-centro"><p class="palco-pre">Telemóveis</p><h2 class="palco-pergunta">A abrir a sala…</h2></div>`;
    try {
      const [{ cliente, servidor }] = await Promise.all([Sala.ligarAoPrimeiro(), Sala.carregar("qrcode")]);
      if (palco.hidden) { cliente.end(true); return; } // fecharam o quiz entretanto
      sala = { cliente, codigo: Sala.novoCodigo(servidor), alunos: new Map(), respostas: new Map(), estado: null };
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
    pararRelogio();
    if (!sala) return;
    const s = sala;
    sala = null;
    clearTimeout(s.reenvio);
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

  // Lista ordenada por pontos, com o lugar de cada um (empates ficam no mesmo lugar).
  function classificacao() {
    const lista = [...sala.alunos.entries()].map(([id, a]) => ({ id, ...a })).sort((x, y) => y.pontos - x.pontos);
    lista.forEach((x, k) => { x.lugar = k && x.pontos === lista[k - 1].pontos ? lista[k - 1].lugar : k + 1; });
    return lista;
  }

  // Resultados para os telemóveis: id -> [pontos desta pergunta, total, lugar].
  function resultados(lista) {
    const res = {};
    lista.forEach(x => { res[x.id] = [x.ganhou, x.pontos, x.lugar]; });
    return res;
  }

  function tabelaHtml(lista, mostrarGanho) {
    return `<ol class="palco-tabela">${lista.slice(0, 5).map(x =>
      `<li><span>${x.lugar}.º</span><b>${esc(x.nome)}</b><span>${x.pontos}${mostrarGanho && x.ganhou ? ` <small>+${x.ganhou}</small>` : ""}</span></li>`).join("")}</ol>`;
  }

  // ----- Ecrãs -----
  function desenharPontos() {
    pontos.forEach((p, n) => { document.getElementById("pontos-" + n).textContent = p; });
  }

  function inicio() {
    pararRelogio();
    i = 0; respondida = false; pontos[0] = pontos[1] = 0; desenharPontos();
    contador.textContent = `${PERGUNTAS.length} perguntas`;
    if (sala) {
      sala.alunos.forEach(a => { a.pontos = 0; a.ganhou = 0; });
      sala.respostas.clear();
      enviarEstado({ fase: "espera" });
      const link = linkAluno(sala.codigo);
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
    pararRelogio();
    if (i >= PERGUNTAS.length) return fim();
    respondida = false;
    const q = PERGUNTAS[i];
    contador.textContent = `Pergunta ${i + 1} de ${PERGUNTAS.length}`;
    if (sala) return leitura();
    corpo.innerHTML = `<h2 class="palco-pergunta">${esc(q.pergunta)}</h2>
      <div class="palco-opcoes">${q.respostas.map((r, n) =>
        `<button type="button" class="op-${n}" data-n="${n}"><span class="letra">${LETRAS[n]}</span><span>${esc(r)}</span></button>`).join("")}</div>
      <div class="palco-porque" data-explica hidden></div>`;
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => b.addEventListener("click", () => responder(+b.dataset.n)));
  }

  // Modo telemóvel, 1.º passo: só a pergunta, para todos lerem.
  function leitura() {
    const q = PERGUNTAS[i];
    const ate = performance.now() + TEMPO_LEITURA * 1000;
    sala.respostas.clear();
    sala.alunos.forEach(a => { a.ganhou = 0; });
    corpo.innerHTML = `<div class="palco-centro palco-leitura">
        <h2 class="palco-pergunta">${esc(q.pergunta)}</h2>
        <div class="palco-barra"><span data-barra></span></div>
        <button class="btn btn-ghost palco-btn" type="button" data-seguinte>Mostrar opções</button>
      </div>`;
    corpo.querySelector("[data-seguinte]").addEventListener("click", opcoes);
    enviarEstado({ fase: "leitura", n: i, pergunta: q.pergunta, ate });
    const barra = corpo.querySelector("[data-barra]");
    relogio = setInterval(() => {
      const falta = ate - performance.now();
      barra.style.width = Math.max(0, 100 * falta / (TEMPO_LEITURA * 1000)) + "%";
      if (falta <= 0) opcoes();
    }, 100);
  }

  // 2.º passo: as opções, com o tempo a contar. Os telemóveis respondem.
  function opcoes() {
    pararRelogio();
    const q = PERGUNTAS[i];
    const tempo = q.tempo || TEMPO_RESPOSTA;
    const ate = performance.now() + tempo * 1000;
    sala.inicioOpcoes = performance.now();
    corpo.innerHTML = `<div class="palco-cabeca">
        <span class="palco-relogio" data-relogio>${tempo}</span>
        <h2 class="palco-pergunta">${esc(q.pergunta)}</h2>
        <span class="palco-quantos" data-respostas></span>
      </div>
      <div class="palco-opcoes">${q.respostas.map((r, n) =>
        `<button type="button" class="op-${n}" data-n="${n}" disabled><span class="letra">${LETRAS[n]}</span><span>${esc(r)}</span></button>`).join("")}</div>
      <div class="palco-porque" data-espera><button class="btn btn-ghost palco-btn" type="button" data-revelar>Acabar o tempo</button></div>
      <div class="palco-porque" data-explica hidden></div>`;
    corpo.querySelector("[data-revelar]").addEventListener("click", revelar);
    enviarEstado({ fase: "pergunta", n: i, pergunta: q.pergunta, respostas: q.respostas, duracao: tempo, ate });
    atualizarSala();
    const mostrador = corpo.querySelector("[data-relogio]");
    relogio = setInterval(() => {
      const falta = Math.ceil((ate - performance.now()) / 1000);
      mostrador.textContent = Math.max(0, falta);
      mostrador.classList.toggle("pouco", falta <= 5);
      if (falta <= 0) revelar();
    }, 200);
  }

  // 3.º passo (telemóveis): acaba o tempo, conta os pontos e mostra a resposta certa.
  function revelar() {
    if (!sala || respondida || sala.estado?.fase !== "pergunta") return;
    pararRelogio();
    respondida = true;
    const q = PERGUNTAS[i];
    const votos = q.respostas.map(() => 0);
    sala.respostas.forEach(({ r, ms }, id) => {
      votos[r]++;
      if (r === q.certa) {
        const a = sala.alunos.get(id);
        a.ganhou = Math.max(PONTOS_MIN, Math.round(PONTOS_MAX * (1 - ms / (TEMPO_PONTOS * 1000))));
        a.pontos += a.ganhou;
      }
    });
    const lista = classificacao();
    enviarEstado({ fase: "revelada", n: i, pergunta: q.pergunta, respostas: q.respostas, certa: q.certa,
      porque: q.porque || "", res: resultados(lista) });
    corpo.querySelector("[data-espera]")?.remove();
    corpo.querySelector("[data-relogio]")?.remove();
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => {
      const k = +b.dataset.n;
      b.classList.add(k === q.certa ? "certa" : "apagada");
      b.insertAdjacentHTML("beforeend", `<span class="votos" title="Respostas nos telemóveis">${votos[k]}</span>`);
    });
    const p = corpo.querySelector("[data-explica]");
    p.hidden = false;
    let titulo = "A certa era " + LETRAS[q.certa] + ".";
    if (sala.respostas.size) titulo += ` Acertaram ${votos[q.certa]} de ${sala.respostas.size}.`;
    p.innerHTML = `<p><b>${esc(titulo)}</b> ${esc(q.porque || "")}</p>
      <button class="btn palco-btn" type="button" data-seguinte>${i + 1 < PERGUNTAS.length ? "Ver classificação" : "Ver o pódio"}</button>`;
    p.querySelector("[data-seguinte]").addEventListener("click", () => (i + 1 < PERGUNTAS.length ? placar() : seguinte()));
    p.querySelector("[data-seguinte]").focus();
  }

  // 4.º passo (telemóveis): classificação entre perguntas.
  function placar() {
    const lista = classificacao();
    corpo.innerHTML = `<div class="palco-centro">
        <p class="palco-pre">Classificação</p>
        ${lista.length ? tabelaHtml(lista, true) : `<p class="palco-placar">Ainda ninguém respondeu.</p>`}
        <button class="btn palco-btn" type="button" data-seguinte>Próxima pergunta</button>
      </div>`;
    corpo.querySelector("[data-seguinte]").addEventListener("click", seguinte);
    corpo.querySelector("[data-seguinte]").focus();
  }

  // Sem telemóveis: n = opção que a turma escolheu no projetor.
  function responder(n) {
    if (respondida || sala) return;
    respondida = true;
    const q = PERGUNTAS[i];
    corpo.querySelectorAll(".palco-opcoes button").forEach(b => {
      const k = +b.dataset.n;
      b.disabled = true;
      if (k === q.certa) b.classList.add("certa");
      else b.classList.add(k === n ? "errada" : "apagada");
    });
    const p = corpo.querySelector("[data-explica]");
    p.hidden = false;
    p.innerHTML = `<p><b>${n === q.certa ? "Certo!" : "A certa era " + LETRAS[q.certa] + "."}</b> ${esc(q.porque || "")}</p>
      <button class="btn palco-btn" type="button" data-seguinte>${i + 1 < PERGUNTAS.length ? "Seguinte" : "Ver o fim"}</button>`;
    p.querySelector("[data-seguinte]").addEventListener("click", seguinte);
    p.querySelector("[data-seguinte]").focus();
  }

  function seguinte() { i++; mostrar(); }

  function fim() {
    pararRelogio();
    contador.textContent = "Fim";
    if (sala) {
      const lista = classificacao();
      enviarEstado({ fase: "fim", top: lista.slice(0, 5).map(x => ({ nome: x.nome, pontos: x.pontos, lugar: x.lugar })), res: resultados(lista) });
      corpo.innerHTML = `<div class="palco-centro palco-podio">
          <p class="palco-pre">Acabou o quiz</p>
          <h2 class="palco-titulo">${lista.length ? "Pódio" : "Obrigado!"}</h2>
          ${lista.length ? tabelaHtml(lista, false) : ""}
          ${lista.length > 5 ? `<p class="palco-passo">Os outros ${lista.length - 5} veem o lugar no telemóvel.</p>` : ""}
          <button class="btn palco-btn" type="button" data-de-novo>Jogar outra vez</button>
        </div>`;
    } else {
      const [a, b] = pontos;
      const jogaram = a + b > 0;
      const vencedor = !jogaram ? "" : a === b ? "Empate!" : `Ganhou a equipa ${a > b ? "A" : "B"}!`;
      corpo.innerHTML = `<div class="palco-centro">
          <p class="palco-pre">Acabou o quiz</p>
          <h2 class="palco-titulo">${jogaram ? vencedor : "Obrigado!"}</h2>
          ${jogaram ? `<p class="palco-placar">Equipa A: ${a} · Equipa B: ${b}</p>` : ""}
          <button class="btn palco-btn" type="button" data-de-novo>Jogar outra vez</button>
        </div>`;
    }
    corpo.querySelector("[data-de-novo]").addEventListener("click", inicio);
    if (sala && sala.alunos.size) confetes(corpo);
  }

  // Confetes com as cores das opções (sem bibliotecas).
  function confetes(onde) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const caixa = document.createElement("div");
    caixa.className = "confetes";
    caixa.innerHTML = Array.from({ length: 60 }, (_, k) =>
      `<i class="op-${k % 4}" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 1.2).toFixed(2)}s;animation-duration:${(2.4 + Math.random() * 1.6).toFixed(2)}s;--rodar:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join("");
    onde.appendChild(caixa);
    setTimeout(() => caixa.remove(), 5000);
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
    if (n >= 0 && !sala && !respondida && corpo.querySelector(".palco-opcoes")) { e.preventDefault(); return responder(n); }
    if (e.key === "Enter" || e.key === "ArrowRight") {
      const b = corpo.querySelector("[data-seguinte], [data-de-novo], [data-revelar]");
      const foco = document.activeElement;
      // Avança, a não ser que o foco esteja noutro botão (por exemplo, nos pontos das equipas).
      if (b && (foco === b || !foco || !foco.closest("button"))) { e.preventDefault(); b.click(); }
    }
  });
})();
