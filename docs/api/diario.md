# diary-service: entradas, tags e diário do tarô

Base: `http://localhost:8080/api`. Todas as rotas precisam de login. Código: `backend/services/diary-service`. Tabelas: schema `diary` ([dados.md](../dados.md#schema-diary-diary-service)).

## Entrada (`EntryResponse`)

```json
{
  "id": "c9a2ab88-8a5b-4a70-86a3-1358de3820f3",
  "entryDate": "2026-12-05T10:57:18.152Z",
  "title": "Cristais na janela",
  "content": "Deixei a selenita carregando.",
  "mood": "RADIANTE",
  "tags": ["cristais"],
  "grimoireRefs": ["2aa0a385-5f1a-427a-9884-5d481f08a39a"],
  "moon": {
    "phase": "MINGUANTE",
    "phaseName": "Lua Minguante",
    "sign": "ESCORPIAO",
    "signName": "Escorpião",
    "illumination": 0.117
  },
  "createdAt": "2026-12-05T10:57:18.158Z",
  "updatedAt": "2026-12-05T10:57:18.158Z"
}
```

| Campo | Significado |
|---|---|
| `entryDate` | Momento a que a entrada se refere. Pode ser diferente de `createdAt`, por exemplo quando a entrada é escrita no dia seguinte. |
| `mood` | `CALMA`, `INTUITIVA`, `CANSADA`, `INQUIETA`, `RADIANTE` ou `null` |
| `tags` | nomes em minúsculas, em ordem alfabética |
| `grimoireRefs` | ids de fichas do grimório citadas. Os dados das fichas vêm de `GET /grimoire/{id}`. |
| `moon` | **Calculado pelo serviço** a partir de `entryDate`. O cliente não envia esse campo. Os valores possíveis estão em [dados.md](../dados.md#schema-diary-diary-service). |

---

## `GET /entries`: listar
**200** com uma página de `EntryResponse`, da mais recente para a mais antiga.

| Parâmetro | Exemplo | Efeito |
|---|---|---|
| `tag` | `sonhos` | só entradas com essa tag |
| `phase` | `CHEIA` | só entradas feitas nessa fase da Lua |
| `from` | `2026-12-01` | a partir deste dia (inclusive) |
| `to` | `2026-12-31` | até este dia (inclusive) |
| `grimoireItem` | `2aa0a385-…` | só entradas que citam a ficha (é o "Citado no diário") |
| `page`, `size` | `0`, `20` | paginação (`size` de 1 a 100) |

Os parâmetros podem ser combinados. Os dias de `from` e `to` usam o fuso `YULE_TIMEZONE` (padrão `America/Sao_Paulo`). Quem precisa de um período inteiro (a aba Calendário pede o mês) busca todas as páginas com `size=100`; o front faz isso em `entriesApi.listAll`.

```http
GET /api/entries?tag=cristais&phase=MINGUANTE&from=2026-12-01&to=2026-12-31
```
```json
{ "items": [ { …EntryResponse… } ], "page": 0, "size": 20, "totalItems": 1, "totalPages": 1 }
```

## `POST /entries`: criar
**201** com a `EntryResponse` criada.

```json
{
  "title": "Cristais na janela",
  "content": "Deixei a selenita carregando sob a lua.",
  "mood": "RADIANTE",
  "entryDate": "2026-12-05T22:00:00-03:00",
  "tags": ["Cristais", "lua minguante"],
  "grimoireRefs": ["2aa0a385-5f1a-427a-9884-5d481f08a39a"]
}
```

| Campo | Obrigatório | Regras |
|---|---|---|
| `title` | sim | até 200 caracteres |
| `content` | não | até 50.000 caracteres |
| `mood` | não | um dos valores acima |
| `entryDate` | não | instante ISO 8601. Se faltar, vale o momento do salvamento. |
| `tags` | não | até 20, de 1 a 40 caracteres cada. São normalizadas (minúsculas, sem espaços nas pontas), e as que não existem são criadas. |
| `grimoireRefs` | não | até 50 ids |

## `GET /entries/{id}`: detalhe
**200** com uma `EntryResponse`, ou **404**.

## `PUT /entries/{id}`: alterar
O corpo é igual ao do POST e **substitui** a entrada inteira (tags e citações inclusive). A Lua é recalculada. Responde **200** com a `EntryResponse` atualizada.

## `DELETE /entries/{id}`: apagar
**204**. As tags continuam existindo, só perdem a contagem.

---

## `GET /tags`: tags do usuário
**200**, em ordem alfabética, com o número de entradas em cada tag:
```json
[ { "name": "cristais", "count": 3 }, { "name": "sonhos", "count": 1 } ]
```

---

## Diário do tarô: tiragens guardadas

As tiragens feitas em `/tarot/tiragens` e salvas no diário. As tiragens em si (nomes e posições) e as 78 cartas são conteúdo fixo do frontend (`frontend/src/lib/tiragens.ts` e `src/data/tarot.json`); a API guarda só o que saiu: o id da tiragem, as cartas por posição, a pergunta, as anotações e a Lua.

### Tiragem guardada (`ReadingResponse`)

```json
{
  "id": "6f435cee-2f01-4c02-a499-64cf3b2fca90",
  "readingDate": "2026-12-24T01:00:00Z",
  "spread": "tres-cartas",
  "question": "O que pede atenção?",
  "notes": "A Lua apareceu de novo.",
  "withReversed": true,
  "shuffles": ["INTERCALAR", "CORTAR"],
  "cards": [
    { "position": 1, "card": "ar18", "reversed": false },
    { "position": 2, "card": "cu03", "reversed": true },
    { "position": 3, "card": "pe10", "reversed": false },
    { "position": 4, "card": "ar17", "reversed": false }
  ],
  "moon": {
    "phase": "CHEIA",
    "phaseName": "Lua Cheia",
    "sign": "CANCER",
    "signName": "Câncer",
    "illumination": 0.998
  },
  "createdAt": "2026-12-24T01:02:11.410Z",
  "updatedAt": "2026-12-24T01:02:11.410Z"
}
```

| Campo | Significado |
|---|---|
| `readingDate` | Momento da tiragem (o front manda a hora em que o monte foi aberto). |
| `spread` | Id da tiragem em `lib/tiragens.ts`: `carta-do-dia`, `tres-cartas`, `lua-nova`, `lua-cheia`, `cruz-celta`. O serviço só confere o formato (`[a-z0-9-]`, até 40), então uma tiragem nova no front não muda a API. |
| `withReversed` | Se a leitura valia com cartas invertidas. Quando é `false`, todas as cartas voltam com `reversed: false`. |
| `shuffles` | Os jeitos de embaralhar usados, em ordem: `ALEATORIO`, `INTERCALAR`, `POR_CIMA`, `CORTAR`, `LAVAR`. |
| `cards` | Uma por posição, de 1 a N sem buracos, em ordem. `card` é o código da carta: `ar00`…`ar21` (Arcanos Maiores) ou `wa`/`cu`/`sw`/`pe` + `01`…`14` (Paus, Copas, Espadas, Ouros). |
| `moon` | **Calculado pelo serviço** a partir de `readingDate`, como nas entradas. |

### `GET /readings`: histórico
**200** com uma página de `ReadingResponse`, da mais recente para a mais antiga.

| Parâmetro | Exemplo | Efeito |
|---|---|---|
| `spread` | `cruz-celta` | só essa tiragem |
| `card` | `ar18` | só tiragens em que essa carta saiu |
| `page`, `size` | `0`, `12` | paginação (`size` de 1 a 100) |

```http
GET /api/readings?card=cu03
```
```json
{ "items": [ { …ReadingResponse… } ], "page": 0, "size": 20, "totalItems": 1, "totalPages": 1 }
```

### `POST /readings`: guardar
**201** com a `ReadingResponse` criada.

```json
{
  "spread": "tres-cartas",
  "question": "O que pede atenção?",
  "notes": "",
  "readingDate": "2026-12-23T22:00:00-03:00",
  "withReversed": true,
  "shuffles": ["INTERCALAR", "CORTAR"],
  "cards": [
    { "position": 1, "card": "ar18", "reversed": false },
    { "position": 2, "card": "cu03", "reversed": true },
    { "position": 3, "card": "pe10", "reversed": false },
    { "position": 4, "card": "ar17", "reversed": false }
  ]
}
```

| Campo | Obrigatório | Regras |
|---|---|---|
| `spread` | sim | `[a-z0-9-]`, até 40 caracteres |
| `cards` | sim | de 1 a 20; posições 1 a N, cada uma uma vez; a mesma carta não pode sair duas vezes; códigos válidos. Senão, **400**. |
| `question` | não | até 500 caracteres |
| `notes` | não | até 20.000 caracteres |
| `readingDate` | não | instante ISO 8601. Se faltar, vale o momento do salvamento. |
| `withReversed` | não | padrão `true` |
| `shuffles` | não | até 80 |

### `GET /readings/{id}`: detalhe
**200** com uma `ReadingResponse`, ou **404**.

### `PUT /readings/{id}`: alterar a pergunta e as anotações
As cartas ficam como saíram: só estes dois campos mudam. Responde **200** com a `ReadingResponse` atualizada.
```json
{ "question": "O que pede atenção agora?", "notes": "A Lua apareceu de novo." }
```

### `DELETE /readings/{id}`: apagar
**204**.
