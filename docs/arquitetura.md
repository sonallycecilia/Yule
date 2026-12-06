# Arquitetura do Yule

## Visão geral

```text
                 Navegador (site)            Celular (app Capacitor)
                        \                         /
                         \   mesmo código React  /
                          ▼                     ▼
               ┌──────────────────────────────────────────┐
               │  gateway (nginx)  ·  http://localhost:8080 │   ← única porta pública
               └──────────────────────────────────────────┘
                 │  /           │ /api/auth/*   │ /api/entries, /api/tags
                 │              │               │ /api/grimoire, /api/files
                 ▼              ▼               │ /api/today, /api/calendar, /api/sabbats, /api/rituals
              ┌─────┐   ┌──────────────┐        ▼
              │ web │   │ auth-service │   ┌───────────────┐ ┌──────────────────┐ ┌──────────────────┐
              │nginx│   └──────┬───────┘   │ diary-service │ │ grimoire-service │ │ calendar-service │
              └─────┘          │           └───────┬───────┘ └────────┬─────────┘ └────────┬─────────┘
           (React build)       │                   │                  │   └─ volume "files"  │
                               ▼                   ▼                  ▼                      ▼
               ┌────────────────────────────────────────────────────────────────────────────────┐
               │ PostgreSQL · banco "yule" · schemas: auth │ diary │ grimoire │ calendar         │
               └────────────────────────────────────────────────────────────────────────────────┘
```

Tudo roda em containers definidos no [docker-compose.yml](../docker-compose.yml). Só o gateway expõe porta para fora (8080). O Postgres também fica acessível em `127.0.0.1:5433`, mas só para ferramentas locais.

## Pastas

| Pasta | O que é |
|---|---|
| `frontend/` | React + TypeScript + Vite + Tailwind. É o site e também o app. |
| `mobile/` | Capacitor. Empacota o build de `frontend/` como app Android. Não tem telas próprias. |
| `backend/libs/lunar` | Cálculo da Lua e do Sol em Kotlin puro: fase, iluminação, signo, solstícios. |
| `backend/libs/common` | Código comum aos serviços: segurança JWT, formato de erro, paginação, Swagger, idioma. |
| `backend/services/*-service` | Os 4 microsserviços (Kotlin + Spring Boot 4). |
| `backend/database/init` | Script que roda uma vez ao criar o banco: cria um usuário e um schema por serviço. |
| `backend/gateway` | Configuração do nginx que faz o papel de API Gateway. |
| `scripts/` | `smoke-test.mjs`, um teste de ponta a ponta da API. |
| `docs/` | Esta documentação, o design system e as telas de referência. |

## Microsserviços

| Serviço | Responsável por | Tabelas (schema) | Rotas |
|---|---|---|---|
| **auth-service** | contas, senha, tokens | `auth.users`, `auth.refresh_tokens` | `/auth/*` |
| **diary-service** | entradas do diário e tags; calcula a Lua de cada entrada | `diary.entries`, `diary.tags`, `diary.entry_tags`, `diary.entry_grimoire_refs` | `/entries`, `/tags` |
| **grimoire-service** | fichas, ligações entre fichas, imagens | `grimoire.items`, `grimoire.item_links`, `grimoire.files` | `/grimoire`, `/files` |
| **calendar-service** | Lua de hoje, calendário do mês, Roda do Ano, rituais | `calendar.sabbats`, `calendar.sabbat_content`, `calendar.sabbat_correspondences`, `calendar.sabbat_notes`, `calendar.day_items`, `calendar.rituals` | `/today`, `/calendar`, `/sabbats`, `/rituals` |

Cada serviço tem o mesmo esqueleto, organizado por domínio:

```text
services/diary-service/
├─ build.gradle.kts
└─ src/main/
   ├─ kotlin/com/yule/diary/
   │  ├─ DiaryServiceApplication.kt
   │  ├─ entry/            ← um pacote por assunto
   │  │  ├─ Entry.kt           entidade JPA + repositório
   │  │  ├─ EntryDtos.kt       o que entra e sai na API (request/response)
   │  │  ├─ EntryService.kt    regras de negócio, transações
   │  │  └─ EntryController.kt rotas HTTP
   │  └─ tag/
   └─ resources/
      ├─ application.yml       configuração (com valores padrão para rodar local)
      └─ db/migration/V1__*.sql   tabelas do serviço (Flyway)
```

### Regras que valem para todos

- **Cada serviço é dono dos próprios dados.** Ele usa um usuário de banco próprio (`diary_svc`, …) que só enxerga o próprio schema. Um serviço nunca lê tabela de outro.
- **Referências entre serviços são só ids.** Por exemplo, `diary.entry_grimoire_refs.grimoire_item_id` guarda o id de uma ficha, mas não tem chave estrangeira, porque a ficha mora em outro schema.
- **Os serviços não chamam uns aos outros.** Quando uma tela precisa de dados de dois serviços, o frontend faz duas chamadas. Por exemplo, a ficha do grimório vem de `GET /grimoire/{id}`, e a seção "Citado no diário" vem de `GET /entries?grimoireItem={id}`. A aba Calendário e o Céu do mês juntam quatro chamadas: `GET /calendar?month=` (fases, sabbats e rituais), `GET /calendar/items?month=` (fichas nos dias), `GET /grimoire` (os nomes das fichas) e `GET /entries?from=&to=` (as entradas do diário do mês).
- **O schema é criado só pelo Flyway.** O Hibernate roda com `ddl-auto: validate`, então se a entidade e a tabela divergirem, o serviço não sobe.

## Autenticação

```text
1. POST /api/auth/login {email, senha} ──► auth-service ──► {accessToken (JWT, 15 min), refreshToken (opaco, 30 dias)}
2. GET  /api/entries   Authorization: Bearer <accessToken> ──► diary-service valida o JWT sozinho (mesmo segredo)
3. Quando o access token expira: POST /api/auth/refresh {refreshToken} ──► par novo; o refresh antigo deixa de valer
```

- O JWT é assinado com HS256 usando o segredo `JWT_SECRET`, que todos os serviços compartilham. O `sub` do token é o id do usuário. Cada serviço filtra tudo por esse id, então ninguém vê dados de outro usuário.
- O refresh token fica guardado no banco só como hash SHA-256 e muda a cada uso (rotação).
- Rotas públicas: `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/today`, `/sabbats`, `/sabbats/*` (`/sabbats/content` e `/sabbats/{slug}`) e os Swaggers. Elas ficam em `yule.security.public-paths`. Uma rota com dado da pessoa que caia num padrão público vai também em `yule.security.protected-paths`, que vence as públicas: é o caso de `/sabbats/notes` e `/sabbats/notes/**`. Uma rota nova embaixo de `/sabbats/` com dado da pessoa precisa entrar nessa lista.

## A Lua

O backend calcula a Lua com `backend/libs/lunar`, usando as fórmulas de Jean Meeus (*Astronomical Algorithms*). O frontend calcula com a lib `astronomy-engine`. Os testes em `libs/lunar/src/test` comparam os dois resultados: horários de fase com até 10 minutos de diferença e o mesmo signo.

- **Ao salvar uma entrada**, o diary-service grava `moon_phase`, `moon_sign` e `moon_illumination` calculados a partir de `entry_date`. O cliente nunca envia esses campos.
- **A Roda do Ano segue o hemisfério sul por padrão.** Os sabbats solares (solstícios e equinócios) são calculados ano a ano pela posição do Sol. Os outros têm data fixa. As regras ficam na tabela `calendar.sabbats`. No front, a escolha de hemisfério fica no `localStorage` (chave `yule.hemisferio`, hook `useHemisphere` em `src/lib/hemisphere.ts`), vale para a Roda do Ano, o Céu do mês e a aba Calendário, e é sincronizada entre abas pelo evento `storage`.

## Docker

| Container | Imagem | Observação |
|---|---|---|
| `postgres` | `postgres:17-alpine` | volume `pgdata`; init em `backend/database/init` |
| `auth-service`, `diary-service`, `grimoire-service`, `calendar-service` | `backend/Dockerfile` com `SERVICE=<nome>` | Os 4 compartilham o mesmo estágio de build, então o Gradle compila uma vez só. Rodam com usuário não-root e têm healthcheck em `/actuator/health`. |
| `web` | `frontend/Dockerfile` | build do Vite servido por nginx |
| `gateway` | `nginx:1-alpine` + `backend/gateway/nginx.conf` | roteia `/api/*` para os serviços e `/` para o `web` |

## Decisões e por quê

| Decisão | Motivo |
|---|---|
| Microsserviços por domínio (auth, diário, grimório, calendário) | Pedido do projeto. Cada parte evolui, sobe e escala sozinha. |
| Um Postgres com um schema e um usuário por serviço | Isola os dados como "um banco por serviço" sem o custo de 4 instâncias de banco. Para separar de vez, basta apontar o `DB_URL` de um serviço para outro servidor. |
| nginx como gateway (em vez de Spring Cloud Gateway) | É leve, já é a peça que vai fazer HTTPS em produção e não depende de versões do Spring. |
| JWT HS256 com segredo compartilhado | É simples e cada serviço valida o token sem chamar o auth-service. Se um dia houver serviços de terceiros, o caminho é trocar para RS256 com chave pública. |
| Spring Boot 4.2 (não 3) | O Boot 3 saiu do suporte gratuito. A versão está fixada num lugar só (`backend/build.gradle.kts`). |
| Lua calculada com código próprio (não `commons-suncalc`) | O commons-suncalc não informa o signo nem os solstícios. Com código próprio, o backend dá o mesmo resultado do frontend, sem depender de lib externa. |
