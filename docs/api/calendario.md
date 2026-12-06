# calendar-service: Lua de hoje, calendário, Roda do Ano e rituais

Base: `http://localhost:8080/api`. Código: `backend/services/calendar-service`. Tabelas: schema `calendar` ([dados.md](../dados.md#schema-calendar-calendar-service)).

O "hoje" e o dia em que cada evento cai seguem o fuso `YULE_TIMEZONE` (padrão `America/Sao_Paulo`). O hemisfério é `SUL` por padrão; para trocar, passe `?hemisphere=NORTE`.

## Objetos de Lua

**Lua agora (`MoonNow`)**
```json
{
  "phase": "MINGUANTE",
  "phaseName": "Lua Minguante",
  "sign": "ESCORPIAO",
  "signName": "Escorpião",
  "illumination": 0.117,
  "waxing": false,
  "angle": 319.99
}
```
| Campo | Significado |
|---|---|
| `illumination` | fração iluminada, 0 a 1. Multiplique por 100 para ter a porcentagem. |
| `waxing` | `true` quando a Lua está crescendo. Define o lado iluminado no desenho. |
| `angle` | distância Lua–Sol em graus: 0 = nova, 90 = quarto crescente, 180 = cheia, 270 = quarto minguante |

**Fase principal com horário (`MoonEventDto`)**
```json
{ "phase": "NOVA", "phaseName": "Lua Nova", "at": "2026-12-09T00:52:05Z", "sign": "SAGITARIO", "signName": "Sagitário" }
```
O campo `at` está em UTC. No exemplo, `00:52Z` do dia 9 corresponde a 21h52 do dia 8 em Brasília.

---

## `GET /today`: dados da tela Hoje
Rota pública. **200**:

```json
{
  "date": "2026-12-05",
  "timezone": "America/Sao_Paulo",
  "moon": { "phase": "MINGUANTE", "phaseName": "Lua Minguante", "sign": "ESCORPIAO", "signName": "Escorpião", "illumination": 0.117, "waxing": false, "angle": 319.99 },
  "nextMoonEvents": [
    { "phase": "NOVA", "phaseName": "Lua Nova", "at": "2026-12-09T00:52:05Z", "sign": "SAGITARIO", "signName": "Sagitário" },
    { "phase": "QUARTO_CRESCENTE", "phaseName": "Quarto Crescente", "at": "2026-12-17T05:42:38Z", "sign": "PEIXES", "signName": "Peixes" },
    { "phase": "CHEIA", "phaseName": "Lua Cheia", "at": "2026-12-24T01:28:37Z", "sign": "CANCER", "signName": "Câncer" },
    { "phase": "QUARTO_MINGUANTE", "phaseName": "Quarto Minguante", "at": "2026-12-30T19:00:04Z", "sign": "LIBRA", "signName": "Libra" }
  ],
  "nextSabbat": { "name": "Litha", "description": "Solstício de verão", "date": "2026-12-21", "daysLeft": 16 }
}
```

## `GET /sabbats`: Roda do Ano
Rota pública. Parâmetros: `year` (padrão: ano atual) e `hemisphere`. **200** com os 8 sabbats em ordem de data:
```json
[
  { "slug": "lughnasadh", "name": "Lughnasadh", "description": "Primeira colheita", "date": "2026-02-01", "kind": "FIXO" },
  { "slug": "mabon", "name": "Mabon", "description": "Equinócio de outono", "date": "2026-03-20", "kind": "SOLAR" },
  …
  { "slug": "litha", "name": "Litha", "description": "Solstício de verão", "date": "2026-12-21", "kind": "SOLAR" }
]
```
`kind` diz como a data foi obtida. `FIXO` é sempre o mesmo dia; `SOLAR` é calculado pela posição do Sol em cada ano. `slug` é o nome em minúsculas, o mesmo nos dois hemisférios, e serve para `GET /sabbats/{slug}`. Os sabbats de `GET /calendar` trazem o mesmo `slug`.

## `GET /sabbats/{slug}`: um sabbat com data, significado e correspondências
Rota pública. `{slug}` é o slug de `GET /sabbats` (`litha`; a caixa não importa). Parâmetros: `year` (padrão: ano atual) e `hemisphere` (padrão `SUL`). **200**:
```json
{
  "slug": "litha",
  "name": "Litha",
  "description": "Solstício de verão",
  "hemisphere": "SUL",
  "kind": "SOLAR",
  "date": "2026-12-21",
  "meaning": ["Litha é o dia mais longo do ano. O Sol está no auge da força…", "…"],
  "correspondences": {
    "colors": [{ "name": "Dourado", "note": null }, …],
    "herbs": [{ "name": "Erva-de-são-joão", "note": "hipérico" }, …],
    "crystals": [{ "name": "Citrino", "note": null }, …],
    "symbols": [{ "name": "Sol", "note": null }, …],
    "practices": [{ "name": "Ver o Sol nascer no dia mais longo e saudar a luz", "note": null }, …]
  }
}
```
`meaning` traz os parágrafos em ordem. `correspondences` agrupa os itens por categoria, sempre na ordem `colors`, `herbs`, `crystals`, `symbols`, `practices`, e cada lista na ordem do texto. Em cada item, `note` é a observação que vinha entre parênteses, ou `null`.

**404** se o slug não existir (`GET /sabbats/natal`). **400** se `hemisphere` não for `SUL` nem `NORTE`.

## `GET /sabbats/content`: significado e correspondências
Rota pública, sem parâmetros. **200** com os 8 sabbats na ordem da Roda (Samhain, Yule, Imbolc, Ostara, Beltane, Litha, Lughnasadh, Mabon). O texto é o mesmo nos dois hemisférios; junte com `GET /sabbats` pelo `name` para ter a data.
```json
[
  {
    "name": "Samhain",
    "alsoCalled": ["Ano-novo das bruxas", "Festa dos Ancestrais", "Noite dos Mortos"],
    "themes": ["ancestrais", "morte e renascimento", "véu fino", "encerramento", "intuição"],
    "meaning": ["O Samhain marca o fim da última colheita…", "Diz-se que nesta noite o véu…", "…"],
    "colors": [{ "name": "Preto", "note": null }, { "name": "Laranja", "note": null }, …],
    "herbs": [{ "name": "Artemísia", "note": "sonhos e intuição; não usar na gravidez" }, …],
    "crystals": [{ "name": "Obsidiana", "note": null }, …],
    "symbols": [{ "name": "Maçã cortada ao meio", "note": "a estrela de cinco pontas escondida" }, …],
    "practices": [{ "name": "Montar um altar para os ancestrais, com fotos…", "note": null }, …],
    "journalPrompt": "O que está terminando em você agora, e o que você quer levar para o novo ciclo?"
  },
  …
]
```
`meaning` traz os parágrafos em ordem. Em cada correspondência, `note` é a observação curta que vinha entre parênteses, ou `null`.

## Suas notas sobre os sabbats
Precisam de login. Cada conta tem no máximo uma nota por sabbat ("Minhas percepções"). O `{sabbat}` da rota é o nome, em qualquer caixa (`Litha` ou `litha`).

**`SabbatNoteResponse`**
```json
{ "sabbat": "Litha", "text": "Senti o sol forte.", "createdAt": "2026-12-05T20:54:54Z", "updatedAt": "2026-12-05T20:54:54Z" }
```

| Rota | Resposta |
|---|---|
| `GET /sabbats/notes` | **200**, lista com as suas notas (vazia se não houver nenhuma) |
| `PUT /sabbats/notes/{sabbat}` | **200**, cria ou substitui a nota |
| `DELETE /sabbats/notes/{sabbat}` | **204**; **404** se não houver nota |

Corpo do `PUT`: `{ "text": "Senti o sol forte." }`. `text` é obrigatório, até 50.000 caracteres, e os espaços das pontas são removidos. Erros: **400** se o texto estiver vazio; **404** se o sabbat não existir (`"Sabbat desconhecido: 'Natal'."`).

## `GET /calendar`: um mês
Precisa de login. Parâmetros: `month` (**obrigatório**, `AAAA-MM`) e `hemisphere`. **200**:
```json
{
  "month": "2026-12",
  "hemisphere": "SUL",
  "moonEvents": [
    { "phase": "QUARTO_MINGUANTE", "phaseName": "Quarto Minguante", "at": "2026-12-01T06:09:03Z", "sign": "VIRGEM", "signName": "Virgem" },
    { "phase": "NOVA", "phaseName": "Lua Nova", "at": "2026-12-09T00:52:05Z", "sign": "SAGITARIO", "signName": "Sagitário" },
    …
  ],
  "sabbats": [ { "slug": "litha", "name": "Litha", "description": "Solstício de verão", "date": "2026-12-21", "kind": "SOLAR" } ],
  "rituals": [ { …RitualResponse… } ]
}
```
As entradas do diário do mês não vêm aqui, porque são do diary-service. A aba Calendário as busca em `GET /entries` com um dia de folga em cada ponta (`from=2026-11-30&to=2027-01-01`, `size=100`, todas as páginas) e põe cada entrada no dia pela hora local dela, para que nenhuma mude de dia por causa do fuso. Veja [diario.md](diario.md#get-entries-listar).
Erros: **400** se o mês for inválido (`"Mês inválido: 'dezembro'. Use AAAA-MM, ex.: 2026-12."`).

---

## Fichas do grimório nos dias
Precisam de login. A aba Calendário deixa colocar fichas do grimório em cada dia, com uma nota curta. O serviço guarda só o id da ficha; o nome e o tipo vêm de `GET /grimoire`.

**`DayItemResponse`**
```json
{ "id": "acd9…", "day": "2026-12-23", "itemId": "85a0…", "note": "Lua cheia", "createdAt": "2026-12-06T00:51:37Z" }
```

| Rota | Resposta |
|---|---|
| `GET /calendar/items?month=2026-12` | **200**, as fichas do mês, por dia; **400** se o mês for inválido |
| `POST /calendar/items` | **201**; **409** se a ficha já estiver nesse dia |
| `DELETE /calendar/items/{id}` | **204**; **404** se não existir (a ficha continua no grimório) |

Corpo do `POST`: `{ "day": "2026-12-23", "itemId": "85a0…", "note": "Lua cheia" }`. `day` e `itemId` são obrigatórios; `note` tem até 300 caracteres e os espaços das pontas são removidos.

## Rituais

Todas as rotas de ritual precisam de login.

**`RitualResponse`**
```json
{
  "id": "5b0e…",
  "name": "Banho de limpeza",
  "ritualDate": "2026-12-23",
  "intention": "Fechar o ano",
  "materials": "Alecrim, sal grosso, louro, vela branca",
  "notes": "",
  "entryId": "c9a2ab88-…",
  "createdAt": "2026-12-05T10:57:18Z",
  "updatedAt": "2026-12-05T10:57:18Z"
}
```

| Rota | Resposta |
|---|---|
| `GET /rituals?month=2026-12` | **200**, lista; sem `month` vêm todos, do mais recente para o mais antigo |
| `POST /rituals` | **201**, ritual criado |
| `GET /rituals/{id}` | **200** ou **404** |
| `PUT /rituals/{id}` | **200**; o corpo substitui o ritual inteiro |
| `DELETE /rituals/{id}` | **204** |

Corpo de `POST` e `PUT`:
```json
{ "name": "Banho de limpeza", "ritualDate": "2026-12-23", "intention": "Fechar o ano", "materials": "Alecrim…", "notes": "", "entryId": null }
```
| Campo | Obrigatório | Regras |
|---|---|---|
| `name` | sim | até 120 caracteres |
| `ritualDate` | sim | `AAAA-MM-DD` |
| `intention` | não | até 300 caracteres |
| `materials` | não | até 5.000 caracteres |
| `notes` | não | até 50.000 caracteres |
| `entryId` | não | id de uma entrada do diário |
