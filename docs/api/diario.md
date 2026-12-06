# diary-service: entradas e tags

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
