# auth-service: contas e tokens

Base: `http://localhost:8080/api/auth`. Código: `backend/services/auth-service`. Tabelas: schema `auth` ([dados.md](../dados.md#schema-auth-auth-service)).

## Resposta com tokens (`TokenResponse`)

`register`, `login` e `refresh` devolvem o mesmo formato:

```json
{
  "accessToken": "eyJraWQiOiJNYVhGQlRo…",
  "refreshToken": "zS9V_HqnrY…",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {
    "id": "dce34be2-8a85-4ffb-9cd9-b70437c75047",
    "email": "voce@exemplo.com",
    "displayName": "Lua",
    "createdAt": "2026-12-05T10:57:17.967Z"
  }
}
```

| Campo | Significado |
|---|---|
| `accessToken` | JWT que vai no cabeçalho `Authorization: Bearer …` das outras chamadas. Vale `expiresIn` segundos (15 min). |
| `refreshToken` | Token opaco que vale 30 dias e serve **uma vez só** para pedir um par novo. Guarde num lugar seguro: no app, no armazenamento seguro do Capacitor; no site, em memória ou `localStorage`. |
| `user` | Dados públicos da conta. |

O JWT carrega `sub` (id do usuário), `email`, `name`, `iss` = `yule-auth`, `iat` e `exp`.

---

## `POST /auth/register`: criar conta
Rota pública. Responde **201** com um `TokenResponse`, ou seja, a pessoa já entra logada.

```json
{ "email": "voce@exemplo.com", "password": "minha-senha-longa", "displayName": "Lua" }
```

| Campo | Regras |
|---|---|
| `email` | obrigatório, formato de e-mail, até 254 caracteres; é gravado em minúsculas |
| `password` | 8 a 72 caracteres |
| `displayName` | obrigatório, até 80 caracteres |

Erros: **400** (campos), **409** `"Já existe uma conta com este e-mail."`, **429** (ver login)

## `POST /auth/login`: entrar
Rota pública. Responde **200** com um `TokenResponse`.
```json
{ "email": "voce@exemplo.com", "password": "minha-senha-longa" }
```
Erros: **401** `"E-mail ou senha incorretos."`. A mensagem é a mesma nos dois casos, para não revelar quais e-mails têm conta.

Erro **429** quando o mesmo IP tenta demais (limite do gateway; em produção, 5 por minuto com folga de 5 seguidas):

```json
{ "title": "Muitas tentativas", "status": 429, "detail": "Foram muitas tentativas seguidas. Espere um minuto e tente de novo." }
```

A resposta traz `Retry-After: 60`.

## `POST /auth/refresh`: renovar tokens
Rota pública. Responde **200** com um `TokenResponse` novo. O refresh token enviado deixa de valer (rotação).
```json
{ "refreshToken": "zS9V_HqnrY…" }
```
Erros: **401** quando o token é inválido, expirou ou já foi usado. Nesse caso, faça login de novo.

## `POST /auth/logout`: sair
Rota pública. Responde **204** sem corpo e invalida o refresh token. O access token continua válido até expirar (no máximo 15 min), então o cliente deve descartá-lo.
```json
{ "refreshToken": "zS9V_HqnrY…" }
```

## `GET /auth/me`: quem sou eu
Precisa de login. Responde **200**:
```json
{ "id": "dce34be2-…", "email": "voce@exemplo.com", "displayName": "Lua", "createdAt": "2026-12-05T10:57:17.967Z" }
```
