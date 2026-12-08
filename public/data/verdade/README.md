# Em Busca da Verdade Universal · como adicionar transmissões

Os estudos ficam em `public/data/verdade/{pt,en,es}.json`, um arquivo por idioma, todos com a **mesma estrutura**
(mesma ordem de estudos e seções; só o texto muda). O app lê o arquivo do idioma ativo; o service worker guarda os três para uso offline.

## Estrutura do arquivo

```jsonc
{
  "versao": 1, "lang": "pt",
  "portal": { "voz": "Texto que a Solara fala quando o receptor é sintonizado" },
  "mapa": [                       // Mapa das Transmissões (roteiro)
    { "n": 1, "id": "t1", "t": "Título", "s": "Subtítulo" },   // com "id" = estudo disponível
    { "n": 3, "t": "Tempo e Entropia", "s": "..." }             // sem "id" = "em recepção" (futuro)
  ],
  "estudos": [ { ...estudo... } ]
}
```

## Estudo

| Campo | Para que serve |
|---|---|
| `id`, `n` | identificador (`t3`) e número |
| `xp` | XP ganho ao concluir (uma vez) |
| `req` | `{ "rank": 2, "prev": "t2" }`: patente mínima (0–7, 60·r² XP) e estudo anterior obrigatório |
| `codigo`, `t`, `s` | código holográfico, título e subtítulo |
| `voz` | ids dos MP3 em `public/voz/<lang>/` para a abertura (`intro`) e a interpretação (`interp`) |
| `intro` | abertura da transmissão (narrada) |
| `secoes` | lista de blocos (abaixo), na ordem em que aparecem |
| `interp` | `{ "t", "p": [parágrafos] }`: **Transmissão / interpretação filosófica** (narrada; aparece marcada como "não é fato científico") |
| `pratica` | `{ "t", "passos": [...] }`: prática de co-criação por mentalidade e comportamento |
| `reflexao` | pergunta que pode ser guardada no Diário do Observador |
| `fontes` | `[{ "t": "referência", "u": "https://..." }]` (o `u` é opcional) |

## Blocos de `secoes`

- `{"tipo": "ciencia", "t", "p": [...], "f": [{"e": "fórmula", "l": "legenda"}]}`: **ciência estabelecida**, com fórmulas.
- `{"tipo": "tabela", "t", "cols": [...], "rows": [[...]], "nota"}`: tabela holográfica.
- `{"tipo": "grafico", "g": "escala" | "fenda", "t", "l", ...}`: visualização em canvas (`escala` usa `itens: [[log10_metros, "nome"]]`; `fenda` usa `rot`).
- `{"tipo": "calc", "c": "emc2" | "vazio" | "giro" | "pendulo", "t", "rot": {...rótulos...}, "f": [...]}`: calculadora interativa. Os rótulos ficam no JSON para serem traduzidos; veja os estudos 1 e 2 para o formato de cada `rot`.
- `{"tipo": "ressalva", "t", "p": [...]}`: honestidade científica (limites, interpretações, o que **não** está comprovado).

Texto pode usar só `<b> <i> <em> <strong> <sup> <sub>`; qualquer outra tag é escapada.
Fórmulas são escritas em Unicode + `<sup>/<sub>` (ex.: `E = m c<sup>2</sup>`), sem biblioteca externa, para funcionar offline.

**Regras editoriais:** separe sempre ciência (com valor real e fonte) de interpretação; nunca apresente especulação como fato;
nada de promessas de saúde ou dinheiro. A moldura dos "seres de alta vibração" é narrativa e está coberta pelo aviso do portal.

## Passo a passo para uma nova transmissão

1. Escreva o estudo nos três arquivos (mesma estrutura) e acrescente o `id` no item correspondente de `mapa`.
2. Se precisar de uma calculadora ou gráfico novo, implemente em `public/js/verdade.js` (objetos `CALC` e `GRAF`) e use o nome no JSON.
3. Gere a voz da Solara: `/workspace/kokoro-venv/bin/python tools/verdade_voz.py` (gera só os MP3 que faltam).
4. `python3 tools/build.py` (atualiza a versão do cache offline), teste com `node tests/verdade.mjs` e publique.
