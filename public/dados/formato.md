# Solara Despertar 2126 · Formato aberto dos seus dados (versão 1)

*Open data format · Formato abierto de datos.*

O app guarda tudo no seu aparelho e permite exportar um único arquivo **JSON** (UTF-8). Este documento descreve esse arquivo para que ele possa ser lido por qualquer programa, hoje ou daqui a 100 anos, mesmo sem o app.

## Arquivo completo: `solara-despertar-backup-AAAA-MM-DD.json`

```json
{
  "formato": "solara-despertar-2126",
  "versao": 1,
  "exportadoEm": "2026-12-08T12:00:00.000Z",
  "app": { "nome": "Solara Despertar 2126", "url": "https://solara-despertar-2126.mestresolar.workers.dev", "formatoDoc": "/dados/formato.md" },
  "progresso": { ... },
  "diario": [ ... ],
  "capsulas": [ ... ],
  "animalDePoder": { "animal": "lobo", "numero": 1, "ordemAnimal": 1, "data": "2026-12-08T23:00:00Z", "escolhidoEm": "2026-12-08T23:00:00.000Z", "pendente": false, "arquivo": "https://solara-despertar-2126.mestresolar.workers.dev/api/arquetipos/export" }
}
```

| Campo | Tipo | Significado |
|---|---|---|
| `formato` | texto | Sempre `"solara-despertar-2126"`. |
| `versao` | número | Versão do formato. Versões futuras mantêm os campos desta. |
| `exportadoEm` | data ISO 8601 (UTC) | Momento da exportação. |

### `progresso`
| Campo | Significado |
|---|---|
| `lang` | Idioma (`pt`, `en`, `es`). |
| `xp` | Pontos de experiência. Nível (0–7) = `min(7, floor(sqrt(xp/60)))`: Adormecido, Curioso, Desperto, Observador, Navegador, Arquiteto, Mestre, Fonte. |
| `niveis` | Níveis da Jornada concluídos (1–8). |
| `jogos`, `rec` | Treinos feitos e recorde de XP por jogo. |
| `rit.dias` | Mapa `"AAAA-MM-DD": {"m":1, "n":1}`: rituais da manhã (`m`) e da noite (`n`) feitos em cada dia (data local). |
| `rit.melhor` | Maior sequência de dias com ritual. |
| `rit.lembrete` | Preferências de lembrete (`on`, horários `m` e `n`). |
| `lib.lidas` | IDs das lições estudadas na Biblioteca (`b1-1` … `b8-3`). |
| `diar.xpDias` | Dias em que o diário já rendeu XP. |
| `som` | Som ligado ou desligado. |
| `arq.token` | Token aleatório do aparelho (só fica aqui e no seu backup). O servidor guarda apenas o hash SHA-256 dele, para que a escolha não se repita. |
| `arq.escolha` | `{animal, numero, ordemAnimal, data, escolhidoEm, pendente}`. `pendente: true` quer dizer escolhida offline e ainda na fila de registro. |
| `arq.guiaLido` | Se o Livro dos Arquétipos já foi concluído. |

### `animalDePoder`
Resumo legível da escolha permanente: o id do animal (um dos 30 de `/data/arquetipos.json`), o número no Arquivo Primordial (`numero`), a ordem entre quem escolheu o mesmo animal (`ordemAnimal`) a data do registro (UTC), o momento da escolha no aparelho (`escolhidoEm`) e o endereço do registro público (`arquivo`). Fica `null` se ainda não houver escolha. Ao importar, a escolha só é aplicada se o aparelho ainda não tiver uma. O registro público está descrito em [`arquetipos-registro.md`](arquetipos-registro.md).

### `diario[]`: Diário do Observador
| Campo | Significado |
|---|---|
| `id` | Identificador único. |
| `criado` | Data e hora ISO 8601 (UTC). |
| `tipo` | `pensamento`, `sonho`, `sincronicidade`, `gratidao`, `insight` ou `ritual`. |
| `texto` | O texto escrito. |
| `emocoes` | Emoções escolhidas: `medo`, `ansiedade`, `tristeza`, `raiva`, `culpa`, `confusao`, `curiosidade`, `calma`, `esperanca`, `gratidao`, `alegria`, `confianca`, `amor`. |
| `auto` | Emoções detectadas no texto pelo léxico local (usadas quando `emocoes` está vazio). |
| `consciencia` | Nível de consciência de 1 a 10 (ou `null`). |
| `lang` | Idioma em que foi escrito. |
| `origem` | `ritual-m`, `ritual-n` ou `null`. |

Valência usada no gráfico: medo −2; ansiedade, tristeza, raiva −1,5; culpa −1; confusão −0,5; curiosidade +1; calma, esperança +1,5; gratidão, alegria, confiança, amor +2.

### `capsulas[]`: Cápsulas do Tempo
| Campo | Significado |
|---|---|
| `id`, `criada` | Identificador e data de criação (ISO 8601). |
| `abreEm` | Data em que a cápsula pode ser aberta (ISO 8601). |
| `para` | `eu`, `filhos`, `netos`, `herdeiros` ou `alguem` (com `nome`). |
| `titulo`, `mensagem` | Texto da cápsula. |
| `audio` | `null` ou `{ "mime": "audio/webm", "base64": "..." }`: gravação de voz codificada em Base64. |
| `lang`, `nivel` | Idioma e nível do autor ao selar. |

O selo é uma promessa do app, não criptografia: quem tiver o arquivo pode ler a mensagem. Guarde-o com cuidado.

## Arquivo de uma cápsula: `capsula-AAAA-MM-DD-titulo.json`

```json
{ "formato": "solara-capsula", "versao": 1, "exportadoEm": "...", "app": { ... }, "capsula": { ...mesmos campos de capsulas[]... } }
```

Para entregar a alguém: envie o arquivo. A pessoa importa em **Cápsula → Importar cápsula** e verá a contagem regressiva até a data de abertura.

## Exportações legíveis
- **HTML**: `diario-do-observador-AAAA-MM-DD.html`, abre em qualquer navegador e pode ser impresso.
- **Markdown**: `diario-do-observador-AAAA-MM-DD.md`, texto puro.

## Importar
**Dados → Importar backup** mescla o arquivo com o que já existe: soma registros e cápsulas novos (por `id`), mantém o maior XP e une rituais, níveis e lições.
