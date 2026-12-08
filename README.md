# Solara Despertar 2126 · O Despertar da Matrix

**Projeto Maestria Adelino, evoluído.** Um portal holográfico do ano 2126, em que a Solara, guia em holograma com a própria voz, conduz você do véu da ilusão à maestria, separando ciência e metáfora.

🌐 **Ao vivo:** https://solara-despertar-2126.mestresolar.workers.dev  
🧭 **Rede de App · Portal Solar:** https://rede-de-app.conhecimento-solar.workers.dev

## O que tem dentro

- **Solara em holograma**: rosto animado em canvas (scanlines, glitch, anéis, feixe e paralaxe 3D por toque/giroscópio), com a boca sincronizada ao áudio.
- **Voz real da Solara**: narrações pré-geradas com Kokoro-82M (pt-BR `pf_dora`, en `af_heart`, es `ef_dora`), em MP3 mono de 24 kbps. Cobre a introdução, os 8 níveis, as falas da interface e todas as respostas do banco de conhecimento. Texto dinâmico (respostas da IA) usa uma voz feminina do aparelho.
- **Oráculo, estilo Jarvis**, com a pergunta "Pergunte à Solara":
  - busca local em um banco de **241 tópicos × 3 idiomas (723 verbetes)**, com 88 verbetes aprofundados que trazem **fontes** (autores, estudos, anos) exibidas no oráculo e enviadas à IA, cobrindo os filmes Matrix, a Matrix da vida real, consciência, leis herméticas, criação de realidade, neuroplasticidade, mente e meditação, física quântica (ciência separada da metáfora), maestria e matemática;
  - perguntas abertas vão para um **Cloudflare Worker + Workers AI** (Llama 3.3 70B, com fallback para 3.1 8B), ancorado no banco, com a persona da Solara e no idioma do usuário;
  - funciona offline com o banco local.
- **Frases do Despertar**: 20 falas curtas e atribuídas da trilogia Matrix (personagem, filme, ano), no original em inglês com tradução pt-BR/es, comentário de despertar narrado pela Solara e links para os temas do banco.
- **Livro original "A Matrix da Vida Real · O Despertar de Solara"** (*The Matrix of Real Life · Solara's Awakening* / *La Matrix de la Vida Real · El Despertar de Solara*), 12 capítulos:
  - leitor dentro do app, com índice e capítulos;
  - PDF diagramado (A5, capa holográfica) e EPUB em cada idioma (`public/livro/pdf`, `public/livro/epub`);
  - audiolivro completo narrado pela Solara (Kokoro: `pf_dora`, `af_heart`, `ef_dora`), um MP3 por capítulo (mono, 48 kbps), com player que segue o idioma.
- **Jornada de 8 níveis**: narração, revelação, cartas de verdade que viram, camada matemática com gráfico animado e prática do dia. O progresso fica salvo no aparelho.
- **4 jogos com XP e patentes**:
  - 💊 Pílula Vermelha (quiz);
  - 👁️ Observador (toque nos pensamentos automáticos, deixe os lúcidos subirem);
  - 🧠 Neuroplástico (sequência de memória 3×3 com sons);
  - ⚛️ Dupla Fenda (simulador de interferência com detector ligado/desligado).
- **Santuário da Vida** (feito para durar 100 anos), no início do app:
  - ☀ **Rituais diários de 3 minutos**: manhã e noite, com respiração guiada (4-2-6) sincronizada com a voz da Solara, intenção, prática e pergunta do dia. São 32 dias de conteúdo rotativo em pt/en/es, todos narrados pela Solara (Kokoro): 12 aberturas e fechamentos e 192 falas diárias. Inclui sequência (dias seguidos e maior sequência), XP (+10, ou +15 ao fazer os dois no mesmo dia) e lembrete local opcional por notificação.
  - ✎ **Diário do Observador com memória viva** (IndexedDB, só no aparelho): pensamentos, sonhos, sincronicidades, gratidão e insights, com 13 emoções e nível de consciência. A Solara mostra:
    - linha do tempo emocional e da consciência dos últimos 30 dias;
    - distribuição das emoções e os temas que mais voltam;
    - mudanças como "do medo para a confiança";
    - reflexões semanal e mensal geradas localmente, com léxico emocional em 3 idiomas.
    A reflexão com IA é opcional: envia só um resumo e tem fallback local.
  - ⏳ **Cápsula do Tempo da Consciência**: mensagem escrita e gravação de voz (MediaRecorder) para o eu do futuro, filhos, netos ou herdeiros. Abre em 1, 5, 10, 25 ou 50 anos, ou numa data escolhida, e fica selada com contagem regressiva. Pode ser exportada e importada como arquivo `.json` para passar adiante.
  - ❖ **Biblioteca que cresce por nível**: 24 lições originais (3 por nível × 8 níveis) em pt/en/es, cerca de 14 mil palavras. A 1ª e a 2ª lição de cada nível abrem pelo nível de XP; a 3ª pede também uma sequência de rituais (1, 2, 3, 4, 5, 7, 10 e 14 dias). Cada lição traz prática, pergunta e "próximo passo" (+15 XP por lição).
  - ⛁ **Offline e exportável para sempre**:
    - o service worker guarda o app, os dados, o livro e as capas;
    - vozes e audiolivro podem ser baixados para uso offline, com indicador de armazenamento e pedido de armazenamento persistente;
    - exportação e importação completas em JSON aberto, versão 1, documentado em [`public/dados/formato.md`](public/dados/formato.md);
    - o diário também pode ser exportado em HTML legível e em Markdown.
- **pt-BR / English / Español**, e a voz acompanha o idioma.
- **PWA**: instalável, com service worker, funciona offline, mobile-first, sem frameworks e sem bundler.

## Estrutura

```
public/            site estático servido pelo Worker (assets)
  js/              app.js, games.js, holo.js, voice.js, rain.js, i18n.js, kb-core.js
  voz/{pt,en,es}/  vozes Kokoro pré-geradas
  data/            gerado: kb-*.json, levels, falas, jogos
src/worker.js      API /api/chat e /api/health (Workers AI)
src/index.template.html
  livro/           capas, {pt,en,es}.json (gerados), pdf/, epub/, audio/ (audio fora do git)
kb-src/            banco de conhecimento (fonte, 3 idiomas por verbete; "s" = fontes)
content/           níveis, falas, jogos, frases.json e livro/{pt,en,es}.md (texto do livro)
tools/build.py     gera public/data, index.html, sw.js, manifest, _headers
tools/vozes.py     gera as vozes com kokoro-onnx
tools/imagens.py   rosto, ícones e og:image
tools/audiolivro.py  narração do livro (Kokoro → MP3 por capítulo)
tools/rituais_voz.py voz dos rituais (respiração sincronizada + 32 dias) → public/voz/<lang>/rit-*, rd-*
content/rituais-dias.json, ritual-voz.json, ritual-tempo.json, biblioteca/1..8.json
public/js/vida.js    rituais, diário, cápsula, biblioteca, offline e dados (+ vida-i18n.js, vida-lex.js)
tests/vida.mjs       teste ponta a ponta dos módulos Vida (inclui offline e exportar/importar)
tools/livro/       holo_retrato.py (retrato holográfico), capa.mjs (capas), pdf.mjs (PDFs), epub.py (EPUBs)
tests/smoke.mjs    teste de ponta a ponta com Playwright
tests/livro.mjs    teste de frases, banco, leitor, PDFs, EPUB e audiolivro
```

## Rodar e publicar

```bash
python3 tools/build.py                 # sempre depois de editar kb-src/content/template
npx wrangler@4 dev                     # local (a IA usa a conta Cloudflare)
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler@4 deploy
```

Para regenerar as vozes: `python tools/vozes.py 3`. Precisa de `kokoro-onnx`, de `kokoro-v1.0.onnx` + `voices-v1.0.bin` e do `ffmpeg`. Arquivos já existentes são pulados.

### Livro, PDFs e audiolivro

```bash
.venv-tools/bin/python tools/livro/holo_retrato.py            # retrato holográfico -> /var/tmp/livro-build/holo.png
PWCORE=<playwright-core> node tools/livro/capa.mjs /var/tmp/livro-build/holo.png /var/tmp/livro-build
# (converter capa-*.png em capa-*.jpg, capa-epub-*.jpg e public/livro/capa-*.webp)
PWCORE=<playwright-core> node tools/livro/pdf.mjs /var/tmp/livro-build public/livro/pdf
python3 tools/livro/epub.py /var/tmp/livro-build public/livro/epub
/workspace/kokoro-venv/bin/python tools/audiolivro.py 3       # WAV temporário em /var/tmp, MP3 final em public/livro/audio
```

> **Audiolivro fora do git:** os MP3 de `public/livro/audio/` (cerca de 20 MB por idioma) estão no `.gitignore` para manter o repositório leve. Eles são publicados como assets do Worker no deploy. Para recriá-los numa máquina nova, rode `tools/audiolivro.py` antes do `wrangler deploy`. Os arquivos que já existem são pulados.

## Aviso

Conteúdo educativo e de autoconhecimento. Não substitui acompanhamento médico ou psicológico. Em crise, ligue **188** (CVV) ou acesse cvv.org.br.

Fontes Orbitron e Exo 2, sob a licença SIL OFL. As frases de Matrix são citações curtas, usadas para comentário. Matrix © Warner Bros.; este projeto não é afiliado aos filmes.
