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
  let jogo = { minhas: {}, contadas: [] }; // minhas: pergunta -> opção; contadas: perguntas certas

  function guardarJogo() {
    try { sessionStorage.setItem("quiz-jogo-" + codigo, JSON.stringify(jogo)); } catch (e) { /* sem espaço: tanto faz */ }
  }
  function lerJogo() {
    try { jogo = JSON.parse(sessionStorage.getItem("quiz-jogo-" + codigo)) || jogo; } catch (e) { /* começa do zero */ }
  }
  function mostrarPontos() {
    const p = jogo.contadas.length;
    topoPontos.textContent = cliente ? `${p} ${p === 1 ? "ponto" : "pontos"}` : "";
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

  // Procura a sala em todos os servidores ao mesmo tempo. Em cada um, diz "olá" à sala
  // e espera que o projetor responda com o estado do quiz. Fica com o primeiro que responder.
  function procurarSala(c, n) {
    const topico = Sala.topico(c, "estado");
    return new Promise((ok, falha) => {
      const clientes = [];
      let acabou = false, ligados = 0, falhados = 0;
      const fim = (erro, vencedor, msg) => {
        if (acabou) return;
        acabou = true;
        clearTimeout(t);
        clientes.forEach(cl => { if (cl !== vencedor) cl.end(true); });
        erro ? falha(erro) : ok({ cl: vencedor, primeiro: msg });
      };
      const t = setTimeout(() => fim(new Error(ligados
        ? `Não encontrei a sala ${c}. Confirma o código no ecrã e se o quiz já está aberto no projetor.`
        : "Não consegui ligar a nenhum servidor de mensagens. Experimenta outra rede ou os dados móveis.")), 12000);
      Sala.SERVIDORES.forEach((url, s) => {
        Sala.ligar(url).then(cl => {
          if (acabou) return cl.end(true);
          clientes.push(cl);
          ligados++;
          cl.on("message", (tp, msg) => { if (tp === topico && msg.length) fim(null, cl, msg); });
          cl.subscribe(topico, { qos: 1 }, () => {
            // Pede ao projetor para voltar a mandar o estado (caso o servidor não o tenha guardado).
            cl.publish(Sala.topico(c, "entrar"), JSON.stringify({ id, nome: n }), { qos: 1 });
          });
        }, () => {
          if (++falhados === Sala.SERVIDORES.length) fim(new Error("Não consegui ligar a nenhum servidor de mensagens. Experimenta outra rede ou os dados móveis."));
        });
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
  function responder(n, r) {
    jogo.minhas[n] = r;
    guardarJogo();
    cliente.publish(Sala.topico(codigo, "resp"), JSON.stringify({ id, nome, n, r }), { qos: 1 });
    corpo.querySelector(".aluno-opcoes").classList.add("enviada");
    corpo.querySelectorAll(".aluno-opcoes button").forEach(b => b.classList.toggle("escolhida", +b.dataset.r === r));
    corpo.querySelector("[data-enviada]").textContent = `Enviaste a ${LETRAS[r]}. Podes mudar até o professor revelar.`;
  }

  function opcoes(est, revelar) {
    return `<div class="aluno-opcoes${jogo.minhas[est.n] !== undefined ? " enviada" : ""}">${est.respostas.map((t, r) => {
      const minha = jogo.minhas[est.n] === r;
      const cls = [`op-${r}`, minha ? "escolhida" : "", revelar && r === est.certa ? "certa" : "", revelar && minha && r !== est.certa ? "errada" : ""].join(" ");
      return `<button type="button" class="${cls}" data-r="${r}"${revelar ? " disabled" : ""}><span class="letra">${LETRAS[r]}</span><span>${esc(t)}</span></button>`;
    }).join("")}</div>`;
  }

  function desenhar(msg) {
    if (!msg.length) {
      cliente.end(true);
      cliente = null;
      mostrarPontos();
      corpo.innerHTML = `<h1>O quiz fechou</h1><p>Obrigado por jogares! Fizeste ${jogo.contadas.length} ${jogo.contadas.length === 1 ? "ponto" : "pontos"}.</p>
        <button class="btn" type="button" data-outra>Entrar noutra sala</button>`;
      corpo.querySelector("[data-outra]").addEventListener("click", () => { codigo = ""; ecraEntrar(); });
      return;
    }
    const est = Sala.ler(msg);
    if (!est || est.v !== 1) return;
    // Os números vêm de fora: garante que são mesmo números antes de os pôr na página.
    est.n = Number(est.n) || 0; est.total = Number(est.total) || 0; est.certa = Number(est.certa) || 0;
    if (est.fase === "espera") {
      jogo = { minhas: {}, contadas: [] }; // começou (ou recomeçou) um jogo
      guardarJogo();
      corpo.innerHTML = `<h1>Estás dentro!</h1>
        <p>Olha para o ecrã. Quando o quiz <b>${esc(est.titulo || "")}</b> começar, as perguntas aparecem aqui.</p>`;
    } else if (est.fase === "pergunta" && Array.isArray(est.respostas)) {
      const ja = jogo.minhas[est.n];
      corpo.innerHTML = `<p>Pergunta ${est.n + 1} de ${est.total}</p>
        <h2>${esc(est.pergunta)}</h2>
        ${opcoes(est, false)}
        <p data-enviada>${ja !== undefined ? `Enviaste a ${LETRAS[ja]}. Podes mudar até o professor revelar.` : "Toca na tua resposta."}</p>`;
      corpo.querySelectorAll(".aluno-opcoes button").forEach(b => b.addEventListener("click", () => responder(est.n, +b.dataset.r)));
    } else if (est.fase === "revelada" && Array.isArray(est.respostas)) {
      const minha = jogo.minhas[est.n];
      const acertou = minha === est.certa;
      if (acertou && !jogo.contadas.includes(est.n)) { jogo.contadas.push(est.n); guardarJogo(); }
      const titulo = minha === undefined ? "Não respondeste" : acertou ? "Certo! +1 ponto" : "Desta vez não";
      corpo.innerHTML = `<p>Pergunta ${est.n + 1} de ${est.total}</p>
        <div class="aluno-resultado ${minha === undefined ? "" : acertou ? "bem" : "mal"}">
          <b>${titulo}</b>
          <p>A certa era a ${LETRAS[est.certa]}. ${esc(est.porque || "")}</p>
        </div>
        ${opcoes(est, true)}`;
    } else if (est.fase === "fim") {
      const p = jogo.contadas.length;
      const top = Array.isArray(est.top) ? est.top.slice(0, 5) : [];
      corpo.innerHTML = `<h1>Acabou!</h1>
        <p>Acertaste</p>
        <p class="aluno-grande">${p} de ${est.total}</p>
        ${top.length ? `<p>Pódio no ecrã:</p><ol class="palco-tabela">${top.map((x, k) =>
          `<li><span>${k + 1}.º</span><b>${esc(x.nome)}</b><span>${Number(x.pontos) || 0}</span></li>`).join("")}</ol>` : ""}`;
    }
    mostrarPontos();
  }

  ecraEntrar();
})();
