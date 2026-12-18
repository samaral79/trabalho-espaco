// ===== Perguntas do quiz no projetor =====
// São diferentes das do quiz normal (quiz.js). Estas são sobre a missão DART, pela ordem do grupo.
// Para acrescentar uma pergunta, copia um bloco { ... } e muda o texto.
// "certa" é o número da resposta certa, a contar do 0 (0 = A, 1 = B, 2 = C, 3 = D).
const TITULO_PROJETOR = "Missão DART";
const PERGUNTAS_PROJETOR = [
  { pergunta: "Qual é o nome da missão?",
    respostas: ["DART", "Artemis", "Rosetta", "Apollo"], certa: 0,
    porque: "DART quer dizer Double Asteroid Redirection Test: teste de desvio de um asteroide duplo." },
  { pergunta: "Qual era o objetivo da missão?",
    respostas: ["Trazer rochas de um asteroide", "Testar se uma nave consegue desviar um asteroide", "Destruir um asteroide perigoso", "Fotografar Marte"], certa: 1,
    porque: "Queria testar se uma nave, ao chocar com um asteroide, consegue mudar a órbita dele." },
  { pergunta: "Porque é que era preciso fazer este teste?",
    respostas: ["Um asteroide ia bater na Terra em 2022", "Para encontrar água no espaço", "Para testar um foguetão novo", "Há asteroides que passam perto da Terra, e alguns já chocaram com ela"], certa: 3,
    porque: "É para estarmos preparados. O asteroide do teste não era perigoso para a Terra." },
  { pergunta: "Em que asteroide foi feito o teste?",
    respostas: ["Didymos", "Dimorphos", "Ceres", "Vesta"], certa: 1,
    porque: "Foi no Dimorphos, um asteroide pequeno que anda à volta de outro maior, o Didymos." },
  { pergunta: "Quando é que a nave chocou com o asteroide?",
    respostas: ["15 de fevereiro de 2013", "30 de junho de 1908", "26 de setembro de 2022", "26 de setembro de 2012"], certa: 2,
    porque: "Foi a 26 de setembro de 2022. As datas de 1908 e 2013 são Tunguska e Tcheliabinsk." },
  { pergunta: "Que agência espacial fez a missão?",
    respostas: ["ESA", "SpaceX", "Roscosmos", "NASA"], certa: 3,
    porque: "Foi a NASA, a agência espacial dos Estados Unidos." },
  { pergunta: "A missão correu bem?",
    respostas: ["Não: a nave falhou o asteroide", "Não: o asteroide desfez-se todo", "Sim: a volta do Dimorphos ficou 32 minutos mais curta", "Sim: o asteroide caiu na Terra"], certa: 2,
    porque: "O choque travou o Dimorphos cerca de 2,7 mm/s, e a volta ao Didymos passou de 11 h 55 min para 11 h 23 min." },
];
