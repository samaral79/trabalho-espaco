# Trabalho de grupo: o Sistema Solar

Página do trabalho sobre o espaço, feita com HTML, CSS e JavaScript (Three.js), sem build.
O Sistema Solar 3D, os cartões dos planetas e o laboratório do peso vêm do Órbita.

## O que já está feito

- Capa com o **Sistema Solar 3D** (Sol, planetas, luas, Plutão, controlo do tempo e escala real). Clica num corpo para lá ir.
- **Ficha do trabalho**: escola, turma, disciplina, professor(a), data e os 4 nomes do grupo.
- Secções: **Introdução**, **O Sol**, **Os planetas** (8 cartões), **Planetas anões** (5 cartões), **Fotos reais**, **A maquete**, **Laboratório do peso**, **Quiz**, **Conclusão** e **Fontes** (com um espaço para declarar o uso de IA).

## O que falta (para o grupo)

Tudo o que está por preencher aparece na página **com um contorno tracejado** e a etiqueta "A preencher", e o botão escuro no canto diz quantas partes faltam (clica nele para saltar para a próxima).

Ver [COMO-PREENCHER.md](COMO-PREENCHER.md) para os passos.

## Ver no computador

```bash
python3 -m http.server 8765
```

e abre http://localhost:8765 (tem de ser por servidor, não a abrir o ficheiro, por causa dos módulos JS).

## Ficheiros

| Ficheiro | Para quê |
|---|---|
| `index.html` | O texto todo da página |
| `trabalho.css` | Estilos do texto, ficha, fotos, quiz e partes por preencher |
| `style.css` | Cores, letras, navegação, capa 3D, cartões e laboratório do peso |
| `solar-core.js`, `solar.js` | Sistema Solar 3D |
| `peso.js` | Laboratório "quanto pesavas noutro mundo" |
| `quiz.js` | Perguntas do quiz |
| `script.js` | Barra de navegação, entrada das secções e o aviso das partes por preencher |
| `img/` | Onde pôr as fotos |
