// ===== Responder ao quiz no telemóvel =====
// O aluno entra na sala com o código do projetor (ou pelo QR) e escolhe a resposta aqui.
(function () {
  const corpo = document.getElementById("aluno-corpo");
  const topoSala = document.getElementById("aluno-sala");
  const topoPontos = document.getElementById("aluno-pontos");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETRAS = ["A", "B", "C", "D"];
  const params = new URLSearchParams(location.search);

  // Guarda-se só neste separador do browser: um id ao calhas e as respostas dadas.
  function guardado(chave, criar) {
    try {
      let v = sessionStorage.getItem(chave);
      if (!v) { v = criar(); sessionStorage.setItem(chave, v); }
      return v;
    } catch (e) { return criar(); }
  }
  const id = guardado("quiz-id", () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36));

  let cliente = null, codigo = "", nome = "";
  // minhas: pergunta -> opção escolhida; total: pontos (vêm do projetor); lugar: lugar na classificação.
  let jogo = { minhas: {}, total: 0, lugar: 0 };
  let relogio = null, ecraAtual = "";

  function guardarJogo() {
    try { sessionStorage.setItem("quiz-jogo-" + codigo, JSON.stringify(jogo)); } catch (e) { /* sem espaço: tanto faz */ }
  }
  function lerJogo() {
    try { jogo = Object.assign(jogo, JSON.parse(sessionStorage.getItem("quiz-jogo-" + codigo))); } catch (e) { /* começa do zero */ }
  }
  function mostrarPontos() {
    topoPontos.textContent = cliente ? `${jogo.total} ${jogo.total === 1 ? "ponto" : "pontos"}` : "";
  }
  function pararRelogio() { if (relogio) { clearInterval(relogio); relogio = null; } }

  // Conta para trás no elemento [data-tempo] a partir dos segundos que faltam.
  function contar(segundos) {
    pararRelogio();
    const ate = Date.now() + segundos * 1000;
    const el = corpo.querySelector("[data-tempo]");
    const passo = () => {
      const falta = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
      if (el) { el.textContent = falta; el.classList.toggle("pouco", falta <= 5); }
      if (!falta) { pararRelogio(); fecharRespostas(); }
    };
    passo();
    relogio = setInterval(passo, 250);
  }

  // Acabou o tempo: quem ainda não respondeu já não pode responder (o projetor não aceitava).
  function fecharRespostas() {
    if (!corpo.querySelector(".aluno-opcoes:not(.enviada)")) return;
    corpo.querySelectorAll(".aluno-opcoes button").forEach(b => { b.disabled = true; });
    corpo.querySelector("[data-enviada]").textContent = "O tempo acabou.";
  }

  // ----- Entrar -----
  function ecraEntrar(erro) {
    let nomeGuardado = "";
    try { nomeGuardado = localStorage.getItem("quiz-nome") || ""; } catch (e) { /* sem localStorage */ }
    const codigoLink = Sala.limparCodigo(params.get("sala"));
    corpo.innerHTML = `<h1>Entrar no quiz</h1>
      <p>Escreve uma alcunha ou só o primeiro nome. Aparece no ecrã da turma.</p>
      ${erro ? `<p class="aluno-erro">${esc(erro)}</p>` : ""}
      <form class="aluno-form" novalidate>
        <label>Código da sala
          <input name="codigo" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="4" required value="${esc(codigo || codigoLink)}" placeholder="ABCD">
        </label>
        <label>O teu nome
          <input name="nome" autocomplete="nickname" maxlength="20" required value="${esc(nome || nomeGuardado)}" placeholder="Ex.: Rita">
        </label>
        <button class="btn" type="submit">Entrar</button>
      </form>`;
    const f = corpo.querySelector("form");
    const campo = f.elements;
    (campo.codigo.value ? campo.nome : campo.codigo).focus();
    f.addEventListener("submit", e => {
      e.preventDefault();
      const c = Sala.limparCodigo(campo.codigo.value);
      const n = campo.nome.value.replace(/\s+/g, " ").trim().slice(0, 20);
      if (c.length !== 4) return ecraEntrar("O código tem 4 letras ou números. Está no ecrã da turma.");
      if (!n) { codigo = c; return ecraEntrar("Falta o teu nome."); }
      try { localStorage.setItem("quiz-nome", n); } catch (err) { /* sem localStorage */ }
      entrar(c, n);
    });
  }

  // Procura a sala no servidor que o código indica (o projetor só está nesse). Diz "olá" à sala
  // e espera que o projetor responda com o estado do quiz.
  async function procurarSala(c, n) {
    const topico = Sala.topico(c, "estado");
    const naoHa = `Não encontrei a sala ${c}. Confirma o código no ecrã e se o quiz já está aberto no projetor.`;
    const servidor = Sala.servidorDoCodigo(c);
    if (servidor < 0) throw new Error(naoHa);
    let cl;
    try { cl = await Sala.ligar(Sala.SERVIDORES[servidor]); } catch (e) {
      throw new Error("Não consegui ligar ao servidor de mensagens. Experimenta outra rede ou os dados móveis.");
    }
    return new Promise((ok, falha) => {
      const t = setTimeout(() => { cl.end(true); falha(new Error(naoHa)); }, 8000);
      const ouvir = (tp, msg) => {
        if (tp !== topico || !msg.length) return;
        clearTimeout(t);
        cl.removeListener("message", ouvir);
        ok({ cl, primeiro: msg });
      };
      cl.on("message", ouvir);
      cl.subscribe(topico, { qos: 1 }, () => {
        // Pede ao projetor para voltar a mandar o estado (caso o servidor não o tenha guardado).
        cl.publish(Sala.topico(c, "entrar"), JSON.stringify({ id, nome: n }), { qos: 1 });
      });
    });
  }

  async function entrar(c, n) {
    codigo = c; nome = n;
    corpo.innerHTML = `<h2>A procurar a sala ${esc(c)}…</h2>`;
    let achou;
    try { achou = await procurarSala(c, n); } catch (e) { return ecraEntrar(e.message); }
    cliente = achou.cl;
    lerJogo();
    topoSala.innerHTML = `Sala <b>${esc(c)}</b> · ${esc(n)}`;
    const avisar = () => cliente.publish(Sala.topico(c, "entrar"), JSON.stringify({ id, nome: n }), { qos: 1 });
    cliente.on("connect", avisar); // volta a dizer que está cá se a ligação cair e voltar
    cliente.on("message", (tp, msg) => { if (tp === Sala.topico(c, "estado")) desenhar(msg); });
    avisar();
    desenhar(achou.primeiro);
  }

  // ----- Ecrãs do jogo -----
  // Só conta a primeira resposta (como no Kahoot), por isso os botões ficam bloqueados depois de tocar.
  function responder(n, r) {
    if (jogo.minhas[n] !== undefined) return;
    jogo.minhas[n] = r;
    guardarJogo();
    cliente.publish(Sala.topico(codigo, "resp"), JSON.stringify({ id, nome, n, r }), { qos: 1 });
    corpo.querySelector(".aluno-opcoes").classList.add("enviada");
    corpo.querySelectorAll(".aluno-opcoes button").forEach(b => {
      b.disabled = true;
      b.classList.toggle("escolhida", +b.dataset.r === r);
    });
    corpo.querySelector("[data-enviada]").textContent = `Enviaste a ${LETRAS[r]}. Agora espera pelo fim do tempo.`;
  }

  function opcoes(est, revelar) {
    const ja = jogo.minhas[est.n] !== undefined;
    return `<div class="aluno-opcoes${ja ? " enviada" : ""}">${est.respostas.map((t, r) => {
      const minha = jogo.minhas[est.n] === r;
      const cls = [`op-${r}`, minha ? "escolhida" : "", revelar && r === est.certa ? "certa" : "", revelar && minha && r !== est.certa ? "errada" : ""].join(" ");
      return `<button type="button" class="${cls}" data-r="${r}"${revelar || ja ? " disabled" : ""}><span class="letra">${LETRAS[r]}</span><span>${esc(t)}</span></button>`;
    }).join("")}</div>`;
  }

  // Lê os meus resultados ([pontos desta pergunta, total, lugar]) que o projetor manda.
  function meusResultados(est) {
    const r = est.res && Array.isArray(est.res[id]) ? est.res[id].map(x => Math.max(0, Number(x) || 0)) : null;
    if (r) { jogo.total = r[1]; jogo.lugar = r[2]; guardarJogo(); }
    return r;
  }

  function desenhar(msg) {
    if (!msg.length) {
      pararRelogio();
      cliente.end(true);
      cliente = null;
      mostrarPontos();
      corpo.innerHTML = `<h1>O quiz fechou</h1><p>Obrigado por jogares! Fizeste ${jogo.total} ${jogo.total === 1 ? "ponto" : "pontos"}.</p>
        <button class="btn" type="button" data-outra>Entrar noutra sala</button>`;
      corpo.querySelector("[data-outra]").addEventListener("click", () => { codigo = ""; ecraEntrar(); });
      return;
    }
    const est = Sala.ler(msg);
    if (!est || est.v !== 1) return;
    // Os números vêm de fora: garante que são mesmo números antes de os pôr na página.
    est.n = Number(est.n) || 0; est.total = Number(est.total) || 0; est.certa = Number(est.certa) || 0;
    const restam = Math.min(Math.max(Number(est.restam) || 0, 0), 300);
    // O projetor volta a mandar o mesmo estado quando alguém entra: aí só se acerta o relógio.
    const chave = est.fase + ":" + est.n;
    if (chave === ecraAtual && (est.fase === "leitura" || est.fase === "pergunta")) {
      if (corpo.querySelector("[data-tempo]")) contar(restam);
      return;
    }
    ecraAtual = chave;
    pararRelogio();
    if (est.fase === "espera") {
      jogo = { minhas: {}, total: 0, lugar: 0 }; // começou (ou recomeçou) um jogo
      guardarJogo();
      corpo.innerHTML = `<h1>Estás dentro!</h1>
        <p>Olha para o ecrã. Quando o quiz <b>${esc(est.titulo || "")}</b> começar, as perguntas aparecem aqui.</p>`;
    } else if (est.fase === "leitura") {
      corpo.innerHTML = `<p>Pergunta ${est.n + 1} de ${est.total}</p>
        <h2>${esc(est.pergunta)}</h2>
        <p>Prepara-te: as opções aparecem daqui a pouco.</p>`;
    } else if (est.fase === "pergunta" && Array.isArray(est.respostas)) {
      const ja = jogo.minhas[est.n];
      corpo.innerHTML = `<div class="aluno-cabeca"><span>Pergunta ${est.n + 1} de ${est.total}</span><span class="aluno-tempo" data-tempo></span></div>
        <h2>${esc(est.pergunta)}</h2>
        ${opcoes(est, false)}
        <p data-enviada>${ja !== undefined ? `Enviaste a ${LETRAS[ja]}. Agora espera pelo fim do tempo.` : "Toca na tua resposta. Mais rápido dá mais pontos!"}</p>`;
      corpo.querySelectorAll(".aluno-opcoes button").forEach(b => b.addEventListener("click", () => responder(est.n, +b.dataset.r)));
      contar(restam || Number(est.duracao) || 20);
    } else if (est.fase === "revelada" && Array.isArray(est.respostas)) {
      const minha = jogo.minhas[est.n];
      const r = meusResultados(est);
      const ganhou = r ? r[0] : 0;
      const titulo = minha === undefined ? "Não respondeste" : ganhou ? `Certo! +${ganhou} pontos`
        : minha === est.certa ? "Era a certa, mas chegou fora do tempo" : "Desta vez não";
      corpo.innerHTML = `<p>Pergunta ${est.n + 1} de ${est.total}</p>
        <div class="aluno-resultado ${minha === undefined ? "" : ganhou ? "bem" : "mal"}">
          <b>${titulo}</b>
          <p>A certa era a ${LETRAS[est.certa]}. ${esc(est.porque || "")}</p>
          ${r ? `<p>Tens ${r[1]} pontos e estás em <b>${r[2]}.º lugar</b>.</p>` : ""}
        </div>
        ${opcoes(est, true)}`;
    } else if (est.fase === "fim") {
      const r = meusResultados(est);
      const top = Array.isArray(est.top) ? est.top.slice(0, 5) : [];
      corpo.innerHTML = `<h1>Acabou!</h1>
        ${r ? `<p>Ficaste em</p><p class="aluno-grande">${r[2]}.º</p><p>com ${r[1]} pontos.</p>` : `<p>Obrigado por jogares!</p>`}
        ${top.length ? `<p>Pódio no ecrã:</p><ol class="palco-tabela">${top.map((x, k) =>
          `<li><span>${Number(x.lugar) || k + 1}.º</span><b>${esc(x.nome)}</b><span>${Number(x.pontos) || 0}</span></li>`).join("")}</ol>` : ""}`;
    }
    mostrarPontos();
    if ((est.fase === "revelada" && corpo.querySelector(".aluno-resultado.bem")) || (est.fase === "fim" && jogo.lugar === 1)) confetes();
  }

  // Confetes com as cores das opções (sem bibliotecas).
  function confetes() {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const caixa = document.createElement("div");
    caixa.className = "confetes";
    caixa.innerHTML = Array.from({ length: 36 }, (_, k) =>
      `<i class="op-${k % 4}" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.2).toFixed(2)}s;--rodar:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join("");
    document.body.appendChild(caixa);
    setTimeout(() => caixa.remove(), 4000);
  }

  ecraEntrar();
})();
