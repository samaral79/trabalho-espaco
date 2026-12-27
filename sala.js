// ===== Sala do quiz: liga o projetor aos telemóveis =====
// A página está alojada sem servidor próprio, por isso as mensagens passam por um
// servidor MQTT público e gratuito (é um "carteiro" que entrega mensagens por tópicos).
// O projetor cria uma sala com um código; os telemóveis entram com esse código.
// Só passam nomes (alcunhas) e respostas, por isso pede aos alunos para não usarem o nome completo.
window.Sala = (function () {
  // Servidores públicos. O projetor tenta-os todos ao mesmo tempo e usa o primeiro que responder.
  const SERVIDORES = window.SALA_SERVIDORES || [
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://broker.emqx.io:8084/mqtt",
    "wss://test.mosquitto.org:8081/mqtt",
  ];
  // Bibliotecas guardadas no próprio site (pasta lib/), carregadas só quando são precisas.
  const LIBS = { mqtt: "lib/mqtt.min.js", qrcode: "lib/qrcode.js" };
  const PREFIXO = "orbita-quiz-v1/";
  // Sem letras que se confundem (0/O, 1/I/L).
  const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

  function carregar(nome) {
    if (window[nome]) return Promise.resolve(window[nome]);
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = LIBS[nome];
      s.onload = () => (window[nome] ? ok(window[nome]) : falha(new Error("biblioteca " + nome)));
      s.onerror = () => falha(new Error("Não deu para carregar " + LIBS[nome] + "."));
      document.head.appendChild(s);
    });
  }

  // A primeira letra do código diz em que servidor está a sala. Assim o telemóvel vai direto ao
  // servidor certo (com o QR ou com o código escrito à mão) e não entra numa sala com o mesmo
  // código que outra turma tenha aberto noutro servidor.
  function novoCodigo(servidor) {
    const n = new Uint32Array(4);
    crypto.getRandomValues(n);
    const primeiras = [...ALFABETO].filter((_, k) => k % SERVIDORES.length === servidor);
    return Array.from(n, (x, k) => (k ? ALFABETO[x % ALFABETO.length] : primeiras[x % primeiras.length])).join("");
  }

  // Número do servidor onde está a sala, ou -1 se o código não puder existir.
  function servidorDoCodigo(codigo) {
    const k = ALFABETO.indexOf(codigo[0]);
    return k < 0 ? -1 : k % SERVIDORES.length;
  }

  function limparCodigo(c) {
    return String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  }

  const topico = (codigo, parte) => PREFIXO + codigo + "/" + parte;

  // Liga a um servidor. Resolve com o cliente; falha se não ligar em `espera` ms.
  function ligar(url, espera = 6000) {
    return carregar("mqtt").then(mqtt => new Promise((ok, falha) => {
      const c = mqtt.connect(url, { connectTimeout: espera, reconnectPeriod: 2000, clean: true });
      const t = setTimeout(() => { c.end(true); falha(new Error("sem resposta")); }, espera + 500);
      c.once("connect", () => { clearTimeout(t); ok(c); });
    }));
  }

  // Tenta os servidores todos ao mesmo tempo e fica com o primeiro que ligar
  // (começa pelo indicado em `preferido`, se houver). Devolve { cliente, servidor }.
  function ligarAoPrimeiro() {
    return carregar("mqtt").then(() => new Promise((ok, falha) => {
      let ganhou = false, falharam = 0;
      SERVIDORES.forEach((url, s) => {
        ligar(url).then(cliente => {
          if (ganhou) return cliente.end(true); // já há outro ligado
          ganhou = true;
          ok({ cliente, servidor: s });
        }, () => {
          if (++falharam === SERVIDORES.length) {
            falha(new Error("Nenhum servidor de mensagens respondeu. A rede pode estar a bloquear; experimenta outra rede ou os dados móveis."));
          }
        });
      });
    }));
  }

  function ler(msg) {
    try { return JSON.parse(msg.toString()); } catch (e) { return null; }
  }

  return { SERVIDORES, carregar, novoCodigo, servidorDoCodigo, limparCodigo, topico, ligar, ligarAoPrimeiro, ler };
})();
