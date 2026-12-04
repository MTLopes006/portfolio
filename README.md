# Matheus Lopes — Portfólio

Portfólio de design gráfico e fotografia. A primeira tela é um seletor: de um lado os
projetos de design, do outro as séries de fotos de shows e bandas.

- **Site:** https://matheuslopes.art.br (Vercel)
- **Repositório:** https://github.com/MTLopes006/portfolio

---

## Sumário

1. [Como tudo se conecta](#1-como-tudo-se-conecta)
2. [Estrutura de pastas](#2-estrutura-de-pastas)
3. [Editando pelo chat com o Claude](#3-editando-pelo-chat-com-o-claude)
4. [Editando os arquivos à mão](#4-editando-os-arquivos-à-mão)
5. [Projetos de design](#5-projetos-de-design)
6. [Fotografia](#6-fotografia)
7. [Imagens: tamanhos, formatos e proporções](#7-imagens-tamanhos-formatos-e-proporções)
8. [Ver o site no seu computador](#8-ver-o-site-no-seu-computador)
9. [Identidade visual](#9-identidade-visual)
10. [Problemas comuns](#10-problemas-comuns)

---

## 1. Como tudo se conecta

```
 Você edita (chat ou à mão)  ──►  GitHub (guarda os arquivos)  ──►  Vercel (publica o site)
```

- **GitHub** guarda todas as versões, e dá para voltar a qualquer uma.
- **Vercel** percebe cada mudança na branch `main` e republica o site sozinha, em cerca de
  1 minuto. Ela publica a pasta `site/`.
- **Domínio:** `matheuslopes.art.br`, registrado no Registro.br, com DNS no Cloudflare apontando
  para a Vercel.
- **Cloudflare Workers** (`wrangler.jsonc`) ainda mantém uma cópia em
  portfolio.matheusaugusto2002.workers.dev.

O painel de edição fica em **/admin.html** (seção 3).

Não existe banco de dados nem servidor para manter, e a hospedagem é gratuita.

---

## 2. Estrutura de pastas

```
portfolio/
├── wrangler.jsonc            Configuração do Cloudflare Workers
├── README.md                 Este guia
└── site/                     ← tudo o que vai para o ar
    ├── index.html            Seletor: Design ou Fotografia
    ├── design.html           Landing de design (hero, projetos em destaque, lista)
    ├── projetos.html         Todos os projetos de design, com filtros
    ├── projeto.html          Página de cada projeto (?p=<endereço>)
    ├── fotografia.html       Landing de fotografia (séries)
    ├── foto.html             Página de cada série (?s=<endereço>)
    ├── sobre.html            Bio, experiência, formação, pesquisa, trajetória
    ├── contato.html          Formulário e canais de contato
    ├── content/              ← O CONTEÚDO
    │   ├── profile.json      Nome, cargo, contatos, frase da home, clientes
    │   ├── projects.json     Projetos de design e os blocos de cada página
    │   ├── photography.json  Texto de abertura e as séries de fotos
    │   └── about.json        Bio, experiência, formação, pesquisa, trajetória
    └── assets/
        ├── css/style.css     Identidade visual (cores, tipografia, layout, animações)
        ├── js/main.js        Monta as páginas a partir dos JSON
        ├── js/ui.js          Textos fixos da interface (menus, rótulos), em PT e EN
        └── img/
            ├── projetos/<projeto>/  Imagens dos projetos
            ├── fotografia/<série>/  Fotos das séries
            └── thumbs/              Miniaturas 16:10 dos projetos e séries
```

---

## 3. Editando pelo admin

Abra https://matheuslopes.art.br/admin.html (ou http://localhost:5174/admin.html no computador).

- **Entrar:** o admin pede um token do GitHub, que fica guardado só naquele navegador. Para criar:
  github.com/settings/personal-access-tokens/new, Repository access › Only select repositories ›
  `portfolio`, Permissions › Contents › Read and write. Na branch, `main` é o site no ar.
- **Telas:** à esquerda ficam Perfil (home e contato), Sobre, Textos da interface (menus, botões,
  seletor), cada projeto de design, a página de fotografia e cada série.
- **Textos:** todos editáveis, em português e inglês.
- **Imagens:** clique numa imagem para trocar. Ela é reduzida para até 2400 px (JPG, ou WebP se
  tiver transparência), vai para a mesma pasta da anterior com um nome novo, e a proporção é
  atualizada sozinha. O arquivo antigo continua no repositório.
- **Publicar:** um único commit com todas as telas alteradas. A Vercel atualiza o site em ~1 min.
  Se alguém mudou o mesmo arquivo no GitHub depois que você abriu o admin, ele avisa e não salva.
- **Só testar, sem salvar:** abre o admin sem token, lendo os arquivos do próprio site.

Estrutura (novos blocos, ordem, projetos novos) continua sendo feita pelo chat ou à mão.

## 3b. Editando pelo chat com o Claude

Abra uma sessão do Claude Code na pasta `~/Portfólio` e peça em linguagem natural:

- *"Adicione as fotos da pasta Downloads/bad-luv na série Bad Luv."*
- *"Crie uma seção nova na página do Cifra Club com estes banners."*
- *"Troque a capa do Letras por esta imagem."*

O Claude busca as alterações (`git pull`), edita, testa localmente e envia (`git push`).
As mudanças de redesign ficam na branch `redesign` até você aprovar a publicação na `main`.

---

## 4. Editando os arquivos à mão

O conteúdo está em `site/content/*.json`. Regras do JSON:

- Textos entre aspas duplas: `"texto"`. Para usar aspas dentro do texto, escreva `\"`.
- Itens separados por vírgula, **sem vírgula depois do último**.
- Textos bilíngues: `{ "pt": "Olá", "en": "Hello" }`. Se o inglês ficar vazio, o site mostra o português.
- Imagens: caminho relativo à pasta `site`, ex.: `"assets/img/projetos/letras/capa.jpg"`.

Se o site ficar em branco depois de uma edição, quase sempre é uma vírgula ou aspa
sobrando. Cole o arquivo em https://jsonlint.com para achar o erro.

---

## 5. Projetos de design

O trabalho na Studio Sol fica organizado **por marca**: uma página para o **Cifra Club**, uma
para o **Letras** e uma para a **Studio Sol** (comunicação interna e Songsift). Cada página tem
seções com abas fixas no topo (destaques do site, campanhas, app, social media, lojas de apps…).
As campanhas dos 30 anos (Metas 2026, com a identidade de Natal, e Cifra Club Gold, a assinatura comemorativa) e as camisas comemorativas ficam dentro da página do Cifra Club, cada uma como uma aba.
Nomes usados nas legendas: **destaque** é o banner da home do site (desktop e mobile), **in-app** é a tela que abre dentro do app, **interstitial** é a peça de tela cheia que aparece entre conteúdos (no app, vertical ou horizontal, e no site).
Projetos de clientes e pessoais (Lapso, Pantanal Aromas, Vizzela, Café Sōseki, Fanzine) têm página própria. Os trabalhos feitos para agências de marketing (Polaris, Takeo, Kei, Ton, Célula Arquitetura) ficam juntos em `agencias-de-marketing`, uma aba por cliente.

Endereços antigos (`cifra-club-e-letras`, `natal-2025`, `lojas-de-apps`, `cifra-club-30-anos`, `cifra-club-gold` etc.) redirecionam para a
página da marca.

**Campos de cada projeto** (`projects.json`):

| Campo | Para que serve |
|---|---|
| `slug` | Parte da URL (`projeto.html?p=slug`). Evite mudar depois de publicado |
| `title`, `client`, `role`, `tags`, `year` | Título e ficha do projeto |
| `summary` | Frase de apresentação: aparece na capa e nos carrosséis |
| `category` | Filtro em `projetos.html` (destaque, campanhas, produto, interna, clientes, academico, outros) |
| `cover` + `coverRatio` | Imagem de capa do projeto (o topo da página usa o fundo animado, como a home) |
| `thumb` | Miniatura 16:10 nos cards e carrosséis |
| `showcase` | `true` coloca o projeto nos **Projetos em destaque** da home (até 4). As imagens desse carrossel ficam em `showcaseImgs`; com `"ratio": "largura/altura"` cada uma aparece inteira, no próprio formato |
| `blocks` | O conteúdo da página, em sequência |

**Blocos disponíveis:**

| Bloco (`type`) | Como aparece |
|---|---|
| `lead` | Texto de abertura grande |
| `chapter` | Título de seção (vira uma aba no topo da página), com chamada e texto |
| `text` | Título à esquerda e texto à direita |
| `full` | Imagem de ponta a ponta, com legenda |
| `split` | Imagem com texto ao lado |
| `rows` | Linhas de imagens lado a lado, mesma altura e sem corte. Ideal para desktop + mobile |
| `columns` | Colagem em colunas (como uma prancha do Figma) |
| `ads` | Prancha de banners animados em dois quadros |
| `pair`, `trio` | Duas ou três imagens |
| `deck` | **Pilha que se abre:** slides empilhados que se espalham em fila ao rolar; depois dá para arrastar. Para carrosséis de Instagram |
| `pan` | **Faixa em loop:** uma sequência de telas (ou slides) passando sozinha, arrastável. Para telas de loja de apps. Com `"size": "sm"` a faixa fica baixa, para thumbs horizontais |
| `pairs` | **Destaques em duas linhas:** cada item é o par desktop + mobile (`desktop` e `mobile`, com `img` e `ratio`), lado a lado e em escala grande. Duas linhas desalinhadas que rolam sozinhas e podem ser arrastadas (com até 2 itens, uma linha só). Com `"lines": 3` ficam três linhas |
| `gallery` | **Galeria:** peças lado a lado na mesma altura, abrem em tela cheia |
| `swap` | **Capas que ganham cor:** quadradas em preto e branco que viram coloridas ao passar o mouse (ou tocar). Cada item tem `img` (P&B) e `hover` (colorida) |
| `scatter` | **Cartões espalhados:** uma peça em destaque no centro e as outras em volta, levemente giradas |
| `palette`, `type`, `typeset` | Paleta de cores e amostras tipográficas |
| `quote`, `specs` | Frase de destaque e ficha técnica |

Toda imagem dentro de uma página de projeto abre em tela cheia ao clicar (setas ← → no teclado). Nos carrosséis laterais (`deck`, `pan`, `pairs`) as setas passam só pelas imagens daquele carrossel, e embaixo de cada um há uma barra deslizante que mostra o trecho na tela e move o carrossel ao ser arrastada.

---

## 6. Fotografia

Cada série tem página própria em `foto.html?s=<slug>`, com capa, ficha (data, local, tipo),
mosaico de fotos em tela cheia e navegação para a série anterior e a próxima. Campos em
`photography.json`: banda, tipo, local, data, capa, fotos (com proporção), `layout` e `accent`.

---

## 7. Imagens: tamanhos, formatos e proporções

| Uso | Largura recomendada | Formato | Peso máximo |
|---|---|---|---|
| Capa | 2400 px | JPG 80–85% | ~400 KB |
| Imagens de projeto | 1600–2000 px | JPG 80–85% ou WebP | ~300 KB |
| Fotos de show | 2000 px no lado maior | JPG 80% | ~400 KB |
| Miniatura | 1600 × 1000 (16:10) | JPG | ~250 KB |

- **Nome dos arquivos:** sem espaços nem acentos (`bad-luv-01.jpg`).
- **Proporção:** escreva o tamanho real em pixels, como `largura/altura` (ex.: `2400/1350`), para a imagem aparecer inteira.
- **Do Figma:** exporte o frame (não a seção), para não levar o fundo cinza nem a sangria.

---

## 8. Ver o site no seu computador

```bash
python3 -m http.server 5174 --directory site
```

Abra http://localhost:5174. Abrir o `index.html` com dois cliques **não funciona**,
porque o navegador bloqueia a leitura dos arquivos JSON fora de um servidor.

---

## 9. Identidade visual

- **Cores:** escuro por padrão (branco `#FFFFFF` sobre `#131114`), tema claro opcional, e um único
  acento: o magenta `#FF48B0`.
- **Fontes:** Archivo condensada e pesada nos títulos, Inter no texto, Instrument Serif itálico
  em detalhes pontuais.
- **Movimento:** fundo do hero com degradê e granulação que reage ao mouse, carrosséis em loop
  que aceleram com a rolagem e podem ser arrastados, e elementos que crescem ao entrar na tela.
  Com "reduzir movimento" ligado no sistema, tudo fica parado.
- **Textos fixos** (menus, rótulos, botões): `assets/js/ui.js`.

---

## 10. Problemas comuns

| Problema | Solução |
|---|---|
| Publiquei e o site não mudou | Espere ~1 min e recarregue com Cmd+Shift+R. Veja o status na Vercel |
| Imagem não aparece | Nome com espaço ou acento, ou caminho errado |
| Site em branco | Erro de sintaxe num JSON (seção 4) |
| URL sem `.html` dá 404 | Na Vercel, use sempre os links com `.html` (ex.: `/sobre.html`) |
