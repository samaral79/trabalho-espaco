# Trabalho de grupo: meteoritos

Página do trabalho sobre meteoritos, feita com HTML, CSS e JavaScript, sem build.

## O que já está feito

- **Capa** com o título, uma frase de apresentação e o índice das secções.
- **Ficha do trabalho**: escola, turma, disciplina, professor(a), data e os 4 nomes do grupo.
- Secções: **Introdução**, **Meteoroide, meteoro ou meteorito**, **Tipos de meteoritos**, **Impactos famosos**, **Fotografias**, **A maquete**, **Quiz**, **Conclusão** e **Fontes** (com um espaço para declarar o uso de IA).

## O que falta (para o grupo)

Tudo o que está por preencher aparece na página **com um contorno tracejado** e a etiqueta "A preencher", e o botão escuro no canto diz quantas partes faltam (clica nele para saltar para a próxima).

Ver [COMO-PREENCHER.md](COMO-PREENCHER.md) para os passos.

## Quiz com telemóveis

Carrega em **Responder no telemóvel** (na página ou dentro do quiz). Aparece um QR e um código de 4 letras. Os alunos leem o QR (ou abrem `aluno.html` e escrevem o código) e põem uma alcunha. Depois funciona como o Kahoot:

1. Aparece só a pergunta (5 segundos para ler).
2. Aparecem as opções com o tempo a contar (20 segundos). Cada aluno toca na resposta no telemóvel; só conta a primeira, e só se chegar antes de o tempo acabar.
3. Quando o tempo acaba (ou toda a gente respondeu), aparece a resposta certa e os pontos contam sozinhos: certa logo no início vale 1000 e vai descendo até quase zero aos 10 segundos (depois disso uma certa vale 10), errada vale 0.
4. Classificação, e passa-se à próxima pergunta. No fim aparece o pódio.

Para mudar o tempo de uma pergunta, acrescenta `tempo: 30` (segundos) ao bloco dela em `perguntas-projetor.js`.

- Não precisa de servidor próprio: as mensagens passam por um servidor MQTT público e gratuito (HiveMQ, EMQX ou Mosquitto: o projetor usa o primeiro que responder, e a primeira letra do código diz aos telemóveis qual é).
- Só passam alcunhas e respostas. Quem souber o código pode ver os nomes, por isso o melhor é usar alcunhas ou só o primeiro nome.
- Precisa de internet no computador do projetor e nos telemóveis. Se a rede da escola bloquear, os alunos podem usar dados móveis.
- Para os telemóveis entrarem, a página tem de estar aberta pelo endereço do site (não a partir do ficheiro).

## Ver no computador

```bash
python3 -m http.server 8765
```

e abre http://localhost:8765. Também dá para abrir o `index.html` diretamente no browser.

## Ficheiros

| Ficheiro | Para quê |
|---|---|
| `index.html` | O texto todo da página |
| `trabalho.css` | Estilos do texto, ficha, fotos, quiz e partes por preencher |
| `style.css` | Cores, letras, navegação, capa e cartões |
| `quiz.js` | Perguntas do quiz |
| `perguntas-projetor.js` | Perguntas do quiz no projetor (missão DART) |
| `projetor.js` | Quiz em ecrã inteiro para o projetor |
| `sala.js` | Liga o projetor aos telemóveis (código da sala e mensagens) |
| `aluno.html`, `aluno.js` | Página que os alunos abrem no telemóvel para responder |
| `script.js` | Barra de navegação, entrada das secções e o aviso das partes por preencher |
| `img/` | Onde pôr as fotos |
