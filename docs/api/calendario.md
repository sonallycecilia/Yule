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
  { "name": "Lughnasadh", "description": "Primeira colheita", "date": "2026-02-01", "kind": "FIXO" },
  { "name": "Mabon", "description": "Equinócio de outono", "date": "2026-03-20", "kind": "SOLAR" },
  …
  { "name": "Litha", "description": "Solstício de verão", "date": "2026-12-21", "kind": "SOLAR" }
]
```
`kind` diz como a data foi obtida. `FIXO` é sempre o mesmo dia; `SOLAR` é calculado pela posição do Sol em cada ano.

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
  "sabbats": [ { "name": "Litha", "description": "Solstício de verão", "date": "2026-12-21", "kind": "SOLAR" } ],
  "rituals": [ { …RitualResponse… } ]
}
```
As entradas do diário do mês não vêm aqui, porque são do diary-service. Para tê-las, use `GET /entries?from=2026-12-01&to=2026-12-31`.
Erros: **400** se o mês for inválido (`"Mês inválido: 'dezembro'. Use AAAA-MM, ex.: 2026-12."`).

---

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
