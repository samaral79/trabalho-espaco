# Como preencher o trabalho

Todas as partes por preencher no `index.html` têm `class="todo"`. Quando escreverem o texto, **tirem o `todo`** da class (ou a class toda) e o tracejado amarelo desaparece. Quando já não houver nenhum, o botão "Faltam X partes" também desaparece sozinho.

Exemplo:

```html
<!-- antes -->
<dd class="todo">Nome da escola</dd>
<!-- depois -->
<dd>Escola Secundária de ...</dd>
```

## Lista

1. **Título** (no `<title>` e no `<h1>` lá em cima).
2. **Ficha**: escola, turma, disciplina, professor(a), data e os 4 nomes.
3. **Introdução**: 1 ou 2 parágrafos.
4. **O Sol**: texto do grupo e confirmar os 4 números nas fontes.
5. **Planetas e planetas anões**: rever os textos dos cartões e, se quiserem, mais texto.
6. **Fotos reais**: ver abaixo.
7. **Maquete**: foto e texto sobre como foi feita.
8. **Quiz**: mais perguntas no `quiz.js` (as instruções estão no topo do ficheiro).
9. **Conclusão**.
10. **Fontes** e **uso de IA**.

## Fotos

1. Ponham a foto na pasta `img/` (por exemplo `img/marte.jpg`). Fotos da NASA costumam poder ser usadas em trabalhos escolares; confirmem e escrevam sempre a fonte.
2. No `index.html`, troquem:

```html
<figure class="foto vazia"><span>📷 Marte</span><figcaption class="todo">Fonte</figcaption></figure>
```

por:

```html
<figure class="foto"><img src="img/marte.jpg" alt="Marte"><figcaption>Foto: NASA</figcaption></figure>
```
