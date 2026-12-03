# Como editar o portfólio

Tudo o que muda (vídeos, textos dos cards, prints) fica no topo do arquivo **script.js**, no bloco `SITE`.

## Showreel
Quando subir no YouTube, pegue o código do link (`youtube.com/watch?v=ESTE_CODIGO`) e cole em:

```js
showreel: { youtubeId: "ESTE_CODIGO", formato: "horizontal" },
```

A animação "em breve" some sozinha e entra a thumb do vídeo.

## Trabalhos (carrossel)
Cada vídeo é um item em `trabalhos`. Use `formato: "vertical"` para Shorts/Reels (9:16) e `"horizontal"` para 16:9.
Se deixar `formato: ""`, o site tenta descobrir sozinho.
`selo` é opcional (ex.: `"395 mil views"`).

## Prints de comentários (seção Em destaque)
1. Salve os prints em `assets/comentarios/` (ex.: `1.png`, `2.png`...).
2. Liste os arquivos em `destaque.comentarios`:

```js
comentarios: ["assets/comentarios/1.png", "assets/comentarios/2.png"],
```

Eles passam numa faixa em movimento; ao clicar, abrem ampliados.
Para atualizar as visualizações, mude `visualizacoes: 395000`.

## Ver no computador
O player do YouTube não funciona abrindo o `index.html` com dois cliques. Rode na pasta:

```
python -m http.server 5517
```

e abra http://localhost:5517

## Colocar no ar (grátis)
Arraste a pasta inteira em https://app.netlify.com/drop, ou suba num repositório e ative o GitHub Pages.
