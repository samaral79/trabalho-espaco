# Como preencher o trabalho

Todas as partes por preencher no `index.html` têm `class="todo"`. Quando escreverem o texto, **tirem o `todo`** da class (ou a class toda) e o contorno tracejado desaparece. Quando já não houver nenhum, o botão "Faltam X partes" também desaparece sozinho.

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
4. **O que são**, **Tipos** e **Impactos**: rever os textos dos cartões, escrever o texto do grupo e confirmar os números nas fontes.
5. **Fotografias**: ver abaixo.
6. **Maquete**: foto e texto sobre como foi feita.
7. **Quiz**: mais perguntas no `quiz.js` (as instruções estão no topo do ficheiro).
8. **Conclusão**.
9. **Fontes** e **uso de IA**.

## Fotos

1. Ponham a foto na pasta `img/` (por exemplo `img/meteorito-metalico.jpg`). Fotos da NASA costumam poder ser usadas em trabalhos escolares; confirmem e escrevam sempre a fonte.
2. No `index.html`, troquem:

```html
<figure class="foto vazia"><span>Meteorito metálico</span><figcaption class="todo">Fonte</figcaption></figure>
```

por:

```html
<figure class="foto"><img src="img/meteorito-metalico.jpg" alt="Meteorito metálico"><figcaption>Foto: NASA</figcaption></figure>
```
