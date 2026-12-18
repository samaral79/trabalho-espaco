// ===== Sala do quiz: liga o projetor aos telemóveis =====
// A página está alojada sem servidor próprio, por isso as mensagens passam por um
// servidor MQTT público e gratuito (é um "carteiro" que entrega mensagens por tópicos).
// O projetor cria uma sala com um código; os telemóveis entram com esse código.
// Só passam nomes (alcunhas) e respostas, por isso pede aos alunos para não usarem o nome completo.
window.Sala = (function () {
  // Servidores tentados por ordem. Se o primeiro não responder, tenta o seguinte.
  const SERVIDORES = window.SALA_SERVIDORES || [
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://broker.emqx.io:8084/mqtt",
    "wss://test.mosquitto.org:8081/mqtt",
  ];
  // Bibliotecas carregadas só quando são precisas (versões fixas e verificadas com integrity).
  const LIBS = {
    mqtt: { src: "https://cdn.jsdelivr.net/npm/mqtt@5.18.0/dist/mqtt.min.js",
      integrity: "sha384-fPaUMi3iVOFDLUr6NLsuH7txZoGCxmmPYGMA00IgHv50R98C91hlsgiFF7MR08iR" },
    qrcode: { src: "https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js",
      integrity: "sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA" },
  };
  const PREFIXO = "orbita-quiz-v1/";
  // Sem letras que se confundem (0/O, 1/I/L).
  const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

  function carregar(nome) {
    if (window[nome]) return Promise.resolve(window[nome]);
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = LIBS[nome].src;
      s.integrity = LIBS[nome].integrity;
      s.crossOrigin = "anonymous";
      s.onload = () => (window[nome] ? ok(window[nome]) : falha(new Error("biblioteca " + nome)));
      s.onerror = () => falha(new Error("Não deu para carregar " + nome + " (sem internet?)"));
      document.head.appendChild(s);
    });
  }

  function novoCodigo() {
    const n = new Uint32Array(4);
    crypto.getRandomValues(n);
    return Array.from(n, x => ALFABETO[x % ALFABETO.length]).join("");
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

  // Tenta os servidores por ordem e devolve { cliente, servidor } do primeiro que ligar.
  async function ligarAoPrimeiro(inicio = 0) {
    for (let k = 0; k < SERVIDORES.length; k++) {
      const s = (inicio + k) % SERVIDORES.length;
      try { return { cliente: await ligar(SERVIDORES[s]), servidor: s }; } catch (e) { /* tenta o próximo */ }
    }
    throw new Error("Nenhum servidor de mensagens respondeu. A rede da escola pode estar a bloquear.");
  }

  function ler(msg) {
    try { return JSON.parse(msg.toString()); } catch (e) { return null; }
  }

  return { SERVIDORES, carregar, novoCodigo, limparCodigo, topico, ligar, ligarAoPrimeiro, ler };
})();
