# Solara Despertar 2126 · O Despertar da Matrix

**Projeto Maestria Adelino, evoluído.** Um portal holográfico do ano 2126, em que a Solara, guia em holograma com a própria voz, conduz você do véu da ilusão à maestria, separando ciência e metáfora.

🌐 **Ao vivo:** https://solara-despertar-2126.mestresolar.workers.dev  
🧭 **Rede de App · Portal Solar:** https://rede-de-app.conhecimento-solar.workers.dev

## O que tem dentro

- **Solara em holograma**: rosto animado em canvas (scanlines, glitch, anéis, feixe e paralaxe 3D por toque/giroscópio), com a boca sincronizada ao áudio.
- **Voz real da Solara**: narrações pré-geradas com Kokoro-82M (pt-BR `pf_dora`, en `af_heart`, es `ef_dora`), em MP3 mono de 24 kbps. Cobre a introdução, os 8 níveis, as falas da interface e todas as respostas do banco de conhecimento. Texto dinâmico (respostas da IA) usa uma voz feminina do aparelho.
- **Oráculo, estilo Jarvis**, com a pergunta "Pergunte à Solara":
  - busca local em um banco de 120 tópicos × 3 idiomas (360 verbetes), cobrindo os filmes Matrix, a Matrix da vida real, consciência, leis herméticas, criação de realidade, neuroplasticidade, mente e meditação, física quântica (ciência separada da metáfora), maestria e matemática;
  - perguntas abertas vão para um **Cloudflare Worker + Workers AI** (Llama 3.3 70B, com fallback para 3.1 8B), ancorado no banco, com a persona da Solara e no idioma do usuário;
  - funciona offline com o banco local.
- **Jornada de 8 níveis**: narração, revelação, cartas de verdade que viram, camada matemática com gráfico animado e prática do dia. O progresso fica salvo no aparelho.
- **4 jogos com XP e patentes**:
  - 💊 Pílula Vermelha (quiz);
  - 👁️ Observador (toque nos pensamentos automáticos, deixe os lúcidos subirem);
  - 🧠 Neuroplástico (sequência de memória 3×3 com sons);
  - ⚛️ Dupla Fenda (simulador de interferência com detector ligado/desligado).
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
kb-src/            banco de conhecimento (fonte, 3 idiomas por verbete)
content/           níveis, falas e jogos
tools/build.py     gera public/data, index.html, sw.js, manifest, _headers
tools/vozes.py     gera as vozes com kokoro-onnx
tools/imagens.py   rosto, ícones e og:image
tests/smoke.mjs    teste de ponta a ponta com Playwright
```

## Rodar e publicar

```bash
python3 tools/build.py                 # sempre depois de editar kb-src/content/template
npx wrangler@4 dev                     # local (a IA usa a conta Cloudflare)
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler@4 deploy
```

Para regenerar as vozes: `python tools/vozes.py 3`. Precisa de `kokoro-onnx`, de `kokoro-v1.0.onnx` + `voices-v1.0.bin` e do `ffmpeg`. Arquivos já existentes são pulados.

## Aviso

Conteúdo educativo e de autoconhecimento. Não substitui acompanhamento médico ou psicológico. Em crise, ligue **188** (CVV) ou acesse cvv.org.br.

Fontes Orbitron e Exo 2, sob a licença SIL OFL.
