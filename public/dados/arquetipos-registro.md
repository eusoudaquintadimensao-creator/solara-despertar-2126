# Arquivo dos Animais de Poder · design para 100 anos

*Solara Despertar 2126 · documento público, versão 1 (dezembro de 2026)*

## O que é

Cada pessoa pode escolher **um** entre 30 animais de poder, **uma única vez**. A escolha recebe um número global sequencial (1, 2, 3, …), gravado para sempre num arquivo público e anônimo: o *Arquivo dos Animais de Poder*. Todos veem o total de escolhas, a contagem por animal e os registros mais recentes, por exemplo "Nº 1.024 escolheu a Águia".

## O que é guardado (e o que não é)

Cada registro tem só cinco campos:

| campo | exemplo | significado |
|---|---|---|
| `numero` | `1024` | número global, sequencial, sem lacunas nem repetições |
| `animal` | `"aguia"` | id do animal (lista fixa de 30; a ordem nunca muda) |
| `ordem_animal` | `57` | posição dentro daquele animal ("o 57º a escolher o Lobo") |
| `data` | `"2026-12-08T22:41:07Z"` | data e hora UTC do registro |
| `hash` | `"9f2c…"` (64 hex) | SHA-256 de um token aleatório gerado no aparelho; serve só para que reenviar a mesma escolha devolva o mesmo número |

**Nunca** são guardados nome, e-mail, telefone, endereço de IP, localização ou identificador de navegador. O token do aparelho é um UUID aleatório que só existe no próprio aparelho (e no backup JSON que a pessoa exporta); o servidor só vê o hash dele, salgado com o prefixo `solara-arquivo-v1:`. O hash **não** aparece nas estatísticas nem na exportação pública.

Para conter abuso, o Worker limita registros **novos** por IP (padrão: 12 por minuto) usando apenas a memória volátil do processo; o IP não é gravado em lugar nenhum.

## Como a numeração é garantida

- **Um único Durable Object** (`ArquivoAnimais`, nome `arquivo-animais-v1`) com armazenamento **SQLite** recebe todos os pedidos. Um Durable Object processa um pedido por vez e é fortemente consistente, então nunca há dois "próximos números" iguais.
- O número é calculado e gravado dentro de `transactionSync`: `MAX(numero) + 1`, incremento do contador do animal e `INSERT` acontecem juntos ou não acontecem.
- `numero` é `INTEGER PRIMARY KEY` e `hash` é `UNIQUE`: o próprio banco recusa duplicatas.
- **Idempotência**: se o mesmo token for enviado de novo (rede instável, reenvio offline, clique duplo), o servidor devolve o registro original com `novo: false`. Uma escolha não pode ser trocada nem apagada pela API.

### Até onde os números vão

SQLite guarda inteiros de 64 bits (até 9.223.372.036.854.775.807). Em JavaScript, `Number` é exato até 9.007.199.254.740.991 (mais de 9 quatrilhões). Mesmo com 1 milhão de escolhas por dia durante 100 anos (3,65 × 10¹⁰), estamos a mais de cinco ordens de grandeza do limite. Por segurança, a API também envia `numeroTexto` (o número como texto) para clientes futuros que usem precisão arbitrária.

## API pública

| método | rota | resposta |
|---|---|---|
| `GET` | `/api/arquetipos/stats` | `{ total, porAnimal: {id: n}, recentes: [{numero, animal, ordemAnimal, data}], atualizado }` |
| `POST` | `/api/arquetipos/escolher` | corpo `{ animal, deviceToken }` → `{ numero, numeroTexto, animal, ordemAnimal, data, novo }`; `400` se o animal ou o token forem inválidos; `429` se o limite for excedido |
| `GET` | `/api/arquetipos/export?desde=0&limite=10000` | `{ formato: "solara-arquivo-animais", versao: 1, total, registros: [{numero, animal, ordemAnimal, data}], proximo }`, paginado (até 50.000 por página), em ordem de número |

## Migração para sempre

O arquivo é dado simples e aberto. Para levá-lo a qualquer outro sistema (outro provedor, outro banco, um arquivo estático, um museu digital):

1. Percorra `/api/arquetipos/export` seguindo o campo `proximo` até ele ser `null`.
2. Grave os registros em ordem de `numero`. O próximo número é `total + 1`.
3. Recrie a contagem por animal com `MAX(ordemAnimal)` agrupado por `animal`.

Hashes de idempotência não são exportados publicamente; um sistema novo pode começar sem eles (escolhas antigas continuam guardadas no aparelho de cada pessoa e no backup JSON dela, campo `progresso.arq.escolha`).

**Regras que nunca mudam**: os ids dos 30 animais e a ordem da lista (`src/arquetipos-ids.js`); animais novos, se um dia existirem, entram só no fim.

## No aparelho

A escolha também fica no aparelho (`localStorage`, chave `solara-despertar-2126`, campo `arq`) e entra no backup completo do app (`/dados/formato.md`, campo `animalDePoder`). Se a pessoa escolher sem internet, a escolha fica marcada como `pendente` e é registrada automaticamente quando a conexão voltar. O certificado, o papel de parede e o PDF pessoal são gerados no próprio aparelho e funcionam offline.
