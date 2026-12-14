# API do Yule

Todas as chamadas passam pelo gateway: **`http://localhost:8080/api`**.

| Serviço | Documento | Swagger (com `docker compose up`) |
|---|---|---|
| auth-service | [auth.md](auth.md) | http://localhost:8080/api/docs/auth/swagger-ui/index.html |
| diary-service | [diario.md](diario.md) | http://localhost:8080/api/docs/diary/swagger-ui/index.html |
| grimoire-service | [grimorio.md](grimorio.md) | http://localhost:8080/api/docs/grimoire/swagger-ui/index.html |
| calendar-service | [calendario.md](calendario.md) | http://localhost:8080/api/docs/calendar/swagger-ui/index.html |

Na página http://localhost:8080/api/docs/ estão os links para os quatro Swaggers. Para testar rotas protegidas no Swagger, clique em **Authorize** e cole o `accessToken`.

## Mapa das rotas

| Método e rota | Serviço | Login? | Para quê |
|---|---|---|---|
| `POST /auth/register` | auth | não | criar conta |
| `POST /auth/login` | auth | não | entrar |
| `POST /auth/refresh` | auth | não | renovar tokens |
| `POST /auth/logout` | auth | não | invalidar refresh token |
| `GET /auth/me` | auth | sim | quem sou eu |
| `GET /today` | calendar | não | tela Hoje: Lua, próximas fases, próximo sabbat |
| `GET /sabbats?year=` | calendar | não | Roda do Ano de um ano |
| `GET /calendar?month=` | calendar | sim | mês: fases, sabbats, rituais |
| `GET POST /rituals`, `GET PUT DELETE /rituals/{id}` | calendar | sim | rituais |
| `GET POST /entries`, `GET PUT DELETE /entries/{id}` | diary | sim | entradas do diário |
| `GET /tags` | diary | sim | tags com contagem |
| `GET POST /readings`, `GET PUT DELETE /readings/{id}` | diary | sim | diário do tarô (tiragens guardadas) |
| `GET POST /grimoire`, `GET PUT DELETE /grimoire/{id}` | grimoire | sim | fichas |
| `POST /grimoire/{id}/links`, `DELETE /grimoire/{id}/links/{targetId}` | grimoire | sim | ligar fichas |
| `POST /files`, `GET /files/{id}` | grimoire | sim | imagens |

## Qual tela usa o quê

| Tela do frontend | Chamadas |
|---|---|
| Entrar (`/entrar`) | `POST /auth/login` ou `POST /auth/register`; ao abrir o site com sessão guardada, `POST /auth/refresh` + `GET /auth/me` |
| Hoje | `GET /entries?size=3`; "Como foi sua noite?" faz `POST /entries`. A Lua, as próximas fases e o próximo sabbat são calculados no próprio aparelho (`frontend/src/lib/lunar.ts`, mesmo resultado de `GET /today`). |
| Nova entrada / Editar entrada | `POST /entries` ou `PUT /entries/{id}` (+ `GET /grimoire` para "Citar algo do grimório", + `GET /tags` para sugerir tags) |
| Diário (`/diario`) | `GET /entries?tag=&phase=&page=&size=12` + `GET /tags` para o filtro |
| Entrada (`/diario/{id}`) | `GET /entries/{id}` + `GET /grimoire` (nomes das fichas citadas); apagar: `DELETE /entries/{id}` |
| Tiragens (`/tarot/tiragens`) | as cartas e o sorteio são do front; "Salvar no diário" faz `POST /readings` |
| Diário do tarô (`/tarot/diario`) | `GET /readings?spread=&page=&size=12` |
| Tiragem guardada (`/tarot/diario/{id}`) | `GET /readings/{id}`; pergunta e anotações: `PUT /readings/{id}`; apagar: `DELETE /readings/{id}` |
| Grimório (lista) | `GET /grimoire?type=&q=` |
| Ficha | `GET /grimoire/{id}` + `GET /entries?grimoireItem={id}` ("Citado no diário") + `GET /files/{id}` (foto); ligar: `POST /grimoire/{id}/links`; desligar: `DELETE /grimoire/{id}/links/{targetId}`; apagar: `DELETE /grimoire/{id}` |
| Nova ficha / Editar ficha | `POST /files` (foto) + `POST /grimoire` ou `PUT /grimoire/{id}` |
| Calendário (ainda não feita) | `GET /calendar?month=AAAA-MM` + `GET /entries?from=AAAA-MM-01&to=AAAA-MM-31` |

## Convenções

### Autenticação
Envie o cabeçalho `Authorization: Bearer <accessToken>` em toda rota marcada com "sim". O access token vale **15 minutos**. Quando expirar (resposta 401), chame `POST /auth/refresh` com o `refreshToken` e repita a chamada com o token novo.

### Formato
- O corpo das requisições e respostas é JSON (`Content-Type: application/json`). A única exceção é o upload, que é `multipart/form-data`.
- Os campos usam camelCase.
- Instantes vêm em ISO 8601 UTC, por exemplo `"2026-12-05T10:57:18.152Z"`. Na hora de exibir, o frontend converte para o fuso local.
- Datas sem horário vêm como `"2026-12-21"`, e meses como `"2026-12"`.
- Os enums vêm em MAIÚSCULAS sem acento (`MINGUANTE`, `ESCORPIAO`). Quando aparecem na interface, a resposta traz também um campo `*Name` com o texto pronto (`"phaseName": "Lua Minguante"`, `"signName": "Escorpião"`).
- A iluminação da Lua é um número de 0 a 1. Para mostrar em porcentagem, multiplique por 100.

### Listas paginadas (`GET /entries`, `GET /readings`)
```json
{ "items": [ ... ], "page": 0, "size": 20, "totalItems": 42, "totalPages": 3 }
```
`page` começa em 0, e `size` vai de 1 a 100.

### Erros
Todo erro segue o formato **Problem Details (RFC 9457)**, com `Content-Type: application/problem+json`:

```json
{
  "title": "Dados inválidos",
  "status": 400,
  "detail": "Corrija os campos indicados.",
  "instance": "/auth/register",
  "errors": [
    { "field": "email", "message": "deve ser um endereço de e-mail bem formado" },
    { "field": "password", "message": "deve ter entre 8 e 72 caracteres" }
  ]
}
```

| Status | Quando |
|---|---|
| 400 | campo inválido (`errors` lista quais), JSON mal formado, parâmetro inválido |
| 401 | sem token, token expirado ou inválido; login errado; refresh token inválido |
| 404 | o recurso não existe **ou pertence a outro usuário** (por segurança, os dois casos dão a mesma resposta) |
| 409 | conflito: e-mail já cadastrado, fichas já ligadas |
| 413 | arquivo maior que 5 MB |
| 500 | erro inesperado; o detalhe fica só no log do serviço |

## Testar tudo de uma vez

```bash
docker compose up -d
node scripts/smoke-test.mjs
```

O script cria um usuário descartável, passa por todas as rotas, confere as respostas e no final apaga o que criou.
