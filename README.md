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

No quiz do projetor, carrega em **Responder no telemóvel**. Aparece um QR e um código de 4 letras. Os alunos leem o QR (ou abrem `aluno.html` e escrevem o código), põem uma alcunha e respondem no telemóvel. No projetor vês quantos já responderam, carregas em **Revelar resposta** e no fim aparece o pódio.

- Não precisa de servidor próprio: as mensagens passam por um servidor MQTT público e gratuito (HiveMQ; se falhar, tenta EMQX e Mosquitto).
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
