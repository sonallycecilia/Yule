# grimoire-service: fichas, ligações e imagens

Base: `http://localhost:8080/api`. Todas as rotas precisam de login. Código: `backend/services/grimoire-service`. Tabelas: schema `grimoire` ([dados.md](../dados.md#schema-grimoire-grimoire-service)).

Tipos de ficha (`type`): `CRISTAL`, `ERVA`, `TAROT`, `DEIDADE`, `RITUAL`, `CORRESPONDENCIA`, `CROCHE`. O nome para exibir vem em `typeName` ("Cristal", "Tarô", "Correspondência"…).

## Ficha completa (`ItemDetail`)

```json
{
  "id": "2aa0a385-5f1a-427a-9884-5d481f08a39a",
  "type": "CRISTAL",
  "typeName": "Cristal",
  "name": "Selenita",
  "summary": "Limpeza e clareza.",
  "notes": "Deixo na mesa de cabeceira…",
  "properties": [ { "label": "Elemento", "value": "Ar" }, { "label": "Chakra", "value": "Coronário" } ],
  "imageFileId": "bc406f00-dbad-4442-860c-b02f054b3369",
  "imageUrl": "/api/files/bc406f00-dbad-4442-860c-b02f054b3369",
  "links": [
    { "id": "80334f84-…", "type": "CORRESPONDENCIA", "typeName": "Correspondência", "name": "Lua Cheia", "summary": "", "imageUrl": null }
  ],
  "createdAt": "2026-12-05T10:57:18.066Z",
  "updatedAt": "2026-12-05T10:57:18.066Z"
}
```

| Campo | Significado |
|---|---|
| `summary` | uma linha, mostrada nos cards e abaixo do título |
| `notes` | texto livre da seção "Minhas anotações" |
| `properties` | cards de propriedades (Elemento, Astro…). É uma lista livre de até 12 itens, porque cada tipo de ficha usa rótulos diferentes. |
| `imageUrl` | caminho da imagem (veja `GET /files/{id}`) |
| `links` | fichas ligadas a esta, nos dois sentidos ("Ligado a"), no formato curto `ItemSummary` |

"Citado no diário" não vem aqui porque esse dado é do diary-service. Para buscá-lo, use `GET /entries?grimoireItem={id}`.

---

## `GET /grimoire`: listar e buscar
**200** com uma lista de `ItemSummary`, em ordem alfabética.

| Parâmetro | Exemplo | Efeito |
|---|---|---|
| `type` | `ERVA` | só esse tipo |
| `q` | `selen` | texto no nome ou no resumo (ignora maiúsculas e minúsculas) |

```json
[ { "id": "2aa0…", "type": "CRISTAL", "typeName": "Cristal", "name": "Selenita", "summary": "Limpeza e clareza.", "imageUrl": null } ]
```

## `POST /grimoire`: criar
**201** com a `ItemDetail` criada.

```json
{
  "type": "CRISTAL",
  "name": "Selenita",
  "summary": "Para limpar outros cristais e trazer clareza antes de dormir.",
  "notes": "Não molhar: é solúvel em água.",
  "properties": [ { "label": "Elemento", "value": "Ar" }, { "label": "Melhor fase", "value": "Lua Cheia" } ],
  "imageFileId": "bc406f00-dbad-4442-860c-b02f054b3369"
}
```

| Campo | Obrigatório | Regras |
|---|---|---|
| `type` | sim | um dos tipos acima |
| `name` | sim | até 120 caracteres |
| `summary` | não | até 300 caracteres |
| `notes` | não | até 50.000 caracteres |
| `properties` | não | até 12 itens; `label` até 40, `value` até 120 caracteres |
| `imageFileId` | não | id devolvido por `POST /files`; precisa ser do próprio usuário |

## `GET /grimoire/{id}`: ficha
**200** com uma `ItemDetail`, ou **404**.

## `PUT /grimoire/{id}`: alterar
O corpo é igual ao do POST e substitui a ficha (as ligações não mudam). Responde **200** com a `ItemDetail` atualizada.

## `DELETE /grimoire/{id}`: apagar
**204**. As ligações da ficha somem junto. A imagem continua guardada.

---

## `POST /grimoire/{id}/links`: ligar a outra ficha
```json
{ "targetId": "80334f84-8cdf-4933-ab5c-4983712161fa" }
```
**201** com a `ItemDetail` da ficha `{id}`, já com a ligação nova. A ligação aparece nas duas fichas.
Erros: **400** se a ficha for ligada a ela mesma, **404** se uma das fichas não existir, **409** se as duas já estiverem ligadas (em qualquer sentido).

## `DELETE /grimoire/{id}/links/{targetId}`: desligar
**204**. Funciona nos dois sentidos. Responde **404** se as fichas não estiverem ligadas.

---

## `POST /files`: enviar imagem
`multipart/form-data` com o campo **`file`**. Formatos aceitos: JPEG, PNG, WebP ou GIF, até **5 MB**.

```bash
curl -X POST http://localhost:8080/api/files -H "Authorization: Bearer $TOKEN" -F "file=@selenita.jpg"
```
**201**:
```json
{
  "id": "bc406f00-dbad-4442-860c-b02f054b3369",
  "url": "/api/files/bc406f00-dbad-4442-860c-b02f054b3369",
  "originalName": "selenita.jpg",
  "contentType": "image/jpeg",
  "sizeBytes": 48211,
  "createdAt": "2026-12-05T10:57:18Z"
}
```
Erros: **400** (arquivo vazio ou de outro tipo), **413** (maior que 5 MB).

O fluxo para pôr foto numa ficha é: `POST /files`, depois `POST /grimoire` (ou `PUT`) com `imageFileId` igual ao `id` recebido.

## `GET /files/{id}`: baixar imagem
**200** com os bytes da imagem e o `Content-Type` original. Só o dono consegue baixar.

> **Atenção (frontend):** como a rota exige o cabeçalho `Authorization`, um `<img src="/api/files/…">` simples não funciona. Baixe a imagem com `fetch` e use `URL.createObjectURL(blob)`. Links assinados estão nos próximos passos.
