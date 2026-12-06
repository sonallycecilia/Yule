# 🌙 Yule — Diário e Grimório Digital

Espaço pessoal para registrar e organizar conhecimento místico: diário com fases da lua, grimório (cristais, ervas, tarô, rituais…) e calendário da Roda do Ano.
Funciona como **site** e como **app no celular**, com **um único banco de dados**.

> Detalhes técnicos atualizados: [arquitetura.md](arquitetura.md) · [dados.md](dados.md) · [api/](api/README.md)

---

## 1. Decisões tomadas

| Tema | Decisão | Motivo |
|---|---|---|
| Plataformas | Site + app Android (iOS opcional) | Usar no computador e como diário de bolso |
| Código do front | **Um só código React** para site e app | Evita escrever as telas duas vezes |
| App mobile | **Capacitor** empacota o build do React (pasta `mobile/`) | Mais simples que React Native; dá acesso a notificações e câmera |
| Backend | **Kotlin + Spring Boot 4**, **microsserviços** por domínio: auth, diário, grimório, calendário | Cada parte sobe, evolui e escala sozinha. *(Substitui a decisão inicial de monolito com Spring Boot 3.)* |
| Gateway | **nginx** na frente de tudo, porta única 8080 | Leve, já faz o HTTPS em produção, não depende do Spring |
| Banco | **PostgreSQL** único, **um schema e um usuário por serviço** | Isola os dados de cada serviço sem manter 4 bancos |
| Lua no backend | Biblioteca própria `backend/libs/lunar` (fórmulas de Meeus) | Dá signo e solstícios (o commons-suncalc não dá) e o mesmo resultado do frontend |
| BaaS pago (Supabase etc.) | **Não usar** | Backend próprio, sem custo |
| Comunicação | API REST com JSON sobre HTTPS; erros no formato Problem Details | Front e back são independentes |
| Empacotamento | **Docker Compose** com tudo (banco, serviços, gateway, frontend) | Portável: sobe igual em qualquer máquina |
| Hospedagem | Servidor próprio (ou Oracle Cloud Always Free) com Docker Compose | Gratuito |
| Linguagem do front | **TypeScript** (não Kotlin/JS) | Ecossistema muito maior |

### Ainda em aberto
- [ ] O diário precisa funcionar **offline** e sincronizar depois? (Se sim, planejar banco local no app desde cedo.)
- [ ] Vai ter alguma **parte pública** (grimório aberto/blog)? Por enquanto: **só privado**.

---

## 2. Arquitetura

```
 [Site - navegador]      [App - Android (Capacitor, pasta mobile/)]
         \                    /
          frontend/ (React + TS + Vite)
                   |
        gateway nginx :8080  (/api/* → serviços)
          /        |         |          \
   auth-service diary-service grimoire-service calendar-service   (Kotlin + Spring Boot 4)
          \        |         |          /
       PostgreSQL · schemas auth | diary | grimoire | calendar
```

### Estrutura do repositório

```
Yule/
 ├─ backend/
 │   ├─ services/{auth,diary,grimoire,calendar}-service/
 │   ├─ libs/{common,lunar}/
 │   ├─ database/init/      cria schemas e usuários no Postgres
 │   └─ gateway/nginx.conf
 ├─ frontend/               React + Vite + TS (porta 5173 em dev) → site e app
 ├─ mobile/                 Capacitor (Android)
 ├─ scripts/smoke-test.mjs
 ├─ docker-compose.yml
 └─ docs/
```

---

## 3. Stack

### Backend — `backend/`
| Peça | Escolha |
|---|---|
| Linguagem/framework | Kotlin 2.3 + Spring Boot 4.2 (Java 21) |
| Build | Gradle 9 (Kotlin DSL), multiprojeto, com wrapper |
| Banco | PostgreSQL 17 |
| Migrations | Flyway (uma pasta por serviço) |
| ORM | Spring Data JPA (Hibernate 7) |
| Autenticação | Spring Security + JWT HS256 (access 15 min + refresh 30 dias com rotação) |
| Validação | Jakarta Validation (mensagens em pt-BR) |
| Upload de imagens | Volume Docker `files` via `POST /files` |
| Cálculos lunares | `backend/libs/lunar` (próprio, testado contra o astronomy-engine) |
| Docs da API | springdoc-openapi (Swagger UI por serviço em `/api/docs/`) + `docs/api/*.md` |

### Frontend — `frontend/`
| Peça | Escolha |
|---|---|
| Base | React 19 + TypeScript + Vite |
| UI | Tailwind CSS v3 com os tokens do design system |
| Rotas | React Router 7 |
| Dados/servidor | TanStack Query (quando ligar à API) |
| Editor do diário | TipTap (ou Markdown com `react-markdown`) |
| Lua no cliente | `astronomy-engine` |
| Tipos da API | Gerados do Swagger com `openapi-typescript` |
| App mobile | Capacitor 9 (Android), em `mobile/` |

### Infra
| Peça | Escolha |
|---|---|
| Orquestração | Docker Compose (postgres + 4 serviços + web + gateway) |
| HTTPS / proxy | nginx (gateway); Caddy é alternativa para certificado automático |
| Domínio | Subdomínio DuckDNS (ex.: `yule.duckdns.org`) |
| Backup | `pg_dump` diário via cron + cópia para outro lugar |

---

## 4. Backend — serviços

| Serviço | Pacotes | Rotas (via `/api`) |
|---|---|---|
| auth-service | `user`, `token` | `/auth/*` |
| diary-service | `entry`, `tag` | `/entries`, `/tags` |
| grimoire-service | `item`, `file` | `/grimoire`, `/files` |
| calendar-service | `today`, `sabbat`, `ritual` | `/today`, `/calendar`, `/sabbats`, `/rituals` |
| libs/common | `security`, `web`, `openapi` | — |
| libs/lunar | `Lunar`, `MoonPhase`, `ZodiacSign` | — |

---

## 5. Modelo de dados

Ver [dados.md](dados.md). Resumo:

- `auth`: `users`, `refresh_tokens`
- `diary`: `entries` (com `moon_phase`, `moon_sign`, `moon_illumination` calculados ao salvar), `tags`, `entry_tags`, `entry_grimoire_refs`
- `grimoire`: `items` (`properties jsonb`), `item_links`, `files`
- `calendar`: `sabbats` (regras semeadas, hemisférios sul e norte), `sabbat_content` (texto dos sabbats, semeado a partir de `docs/conteudo/sabbats.md`), `rituals`
- Roda do Ano no **hemisfério sul** por padrão (Yule em junho, Litha em dezembro).

---

## 6. Endpoints

Ver [api/README.md](api/README.md) para todos os detalhes. Todos passam pelo gateway com prefixo `/api`.

```
POST   /auth/register | /auth/login | /auth/refresh | /auth/logout      GET /auth/me
GET    /today                         lua do dia, próximas fases, próximo sabbat (público)
GET    /sabbats?year=&hemisphere=     Roda do Ano (público)
GET    /sabbats/content               significado e correspondências dos 8 sabbats (público)
GET    /sabbats/notes                 suas notas sobre os sabbats
PUT    /sabbats/notes/{sabbat}        cria ou substitui a sua nota
DELETE /sabbats/notes/{sabbat}        apaga a sua nota
GET    /calendar?month=2026-12        fases + sabbats + rituais do mês
GET    /calendar/items?month=2026-12  fichas do grimório colocadas nos dias
POST   /calendar/items                coloca uma ficha num dia
DELETE /calendar/items/{id}           tira a ficha do dia
CRUD   /rituals
GET    /entries?tag=&phase=&from=&to=&grimoireItem=&page=&size=
CRUD   /entries/{id}                  GET /tags
GET    /grimoire?type=&q=             CRUD /grimoire/{id}
POST   /grimoire/{id}/links           DELETE /grimoire/{id}/links/{targetId}
POST   /files                         GET /files/{id}
```

---

## 7. Tasks

### Fase 0 — Fundação
- [x] Repositório com `backend/`, `frontend/`, `mobile/`, `docs/`
- [x] Backend multiprojeto Gradle (Kotlin, Java 21) com libs `common` e `lunar`
- [x] `docker-compose.yml` com Postgres, serviços, gateway e frontend
- [x] Schemas e usuários por serviço (`backend/database/init`) + migrations Flyway
- [x] Auth JWT (register, login, refresh com rotação, logout, me)
- [x] Handler global de erros (Problem Details, pt-BR)
- [x] Swagger por serviço
- [ ] CORS para o app Capacitor (`capacitor://localhost`, `http://localhost`) — no site não é preciso, porque tudo passa pelo mesmo gateway

### Fase 1 — Diário
- [x] Cálculo lunar (fase, signo, iluminação) com testes
- [x] CRUD de entradas com lua automática ao salvar
- [x] Tags + filtros (tag, período, fase, ficha citada)
- [x] Endpoint `/today`
- [x] Front: setup React + Vite + TS + Tailwind + React Router
- [x] Front: home "Hoje" e "Nova entrada"
- [x] Front: cliente da API (`frontend/src/api/`, TanStack Query; tipos escritos à mão espelhando os DTOs) e mocks trocados por chamadas reais
- [ ] Front: gerar os tipos com `openapi-typescript` em vez de escrevê-los à mão
- [x] Front: login, criação de conta e renovação automática do token
- [x] Front: lista do diário (filtro por tag e fase, "Carregar mais"), página da entrada, edição e exclusão

### Fase 2 — Grimório
- [x] Tabelas `items`, `item_links`, `files`
- [x] CRUD de itens com tipos + busca
- [x] Links (nos dois sentidos) e "citado em…" (via `GET /entries?grimoireItem=`)
- [x] Upload de imagens (`/files`)
- [x] Front: lista com filtro e busca, ficha
- [x] Front: criar/editar/apagar ficha, enviar foto, ligar e desligar fichas

### Fase 3 — Calendário e rituais
- [x] Tabelas `sabbats` (seed da Roda do Ano, sul e norte) e `rituals`
- [x] Endpoint `/calendar` e `/sabbats`
- [x] CRUD de rituais ligado a entradas
- [x] Front: Roda do Ano na aba Sabbaths, em `/sabbats` (antes `/calendario`, que hoje redireciona) (roda, lista do ano, próximo sabbat, seletor de ano e de hemisfério salvo no aparelho)
- [x] Testes do sistema em `tests/` (Playwright): critérios de aceite contra as telas de referência e a página real
- [x] Front: "Céu do mês" como barra lateral do site em todas as telas (recolhível, escolha salva no aparelho; no celular fica no fim da aba Sabbaths): grade do mês (fases, sabbats, rituais) e lista das transições do céu (fases com signo e hora, Sol mudando de signo, eclipses, Mercúrio/Vênus/Marte retrógrados), com detalhe do dia escolhido
- [x] Aba Calendário (`/calendario`): painel do dia em cima (céu daquele dia e fichas do grimório colocadas nele; tabela `day_items`, rotas `/calendar/items`) e, embaixo, a grade do mês com quadrados 1×1 (Lua, sabbats, transições do céu, rituais e fichas). A barra lateral continua visível.
- [ ] Front: entradas do diário no calendário mensal (`GET /entries?from=&to=`)
- [x] Conteúdo dos 8 sabbats: significado e correspondências (`docs/conteudo/sabbats.md`)
- [x] Seed do conteúdo dos sabbats na migration (H3): tabela `sabbat_content`, rota `GET /sabbats/content`, gerado por `npm run sabbats:seed`
- [x] Front: setinha em cada sabbat da lista da Roda do Ano, que abre o significado e as correspondências
- [x] Nota pessoal por sabbat ("Minhas percepções"): tabela `sabbat_notes`, rotas `/sabbats/notes`, editor no fim do painel de cada sabbat

### Fase 4 — App e produção
- [x] Capacitor configurado em `mobile/`
- [ ] `npx cap add android` e gerar APK
- [x] Dockerfiles (backend e frontend) + Compose
- [ ] Compose de produção: HTTPS no gateway, segredos fortes no `.env`, sem porta do Postgres exposta
- [ ] Deploy no servidor
- [ ] Backup diário com `pg_dump` + cron
- [ ] Imagens com link assinado (para usar em `<img>` sem cabeçalho de token)
- [ ] Extras: notificações de lua cheia/nova, tiragem de tarô no diário, estatísticas de humor por fase, exportar livreto em PDF

---

## 8. Como rodar

Ver o [README](../README.md) da raiz. Resumo: `docker compose up -d --build` e abrir http://localhost:8080.

---

## 9. Design

- **Design system:** `docs/design-system/` (`README.md` = guia de marca, `tokens.json` = fonte dos tokens, `fonts.html.txt` = tags das fontes). Versão online: https://claude.ai/artifact/7gmNEeMktEAbNx4Zq799t3
- **Telas de referência:** `docs/telas/*.html` (abra no navegador ou com a extensão *Live Server*). Versão editável: https://claude.ai/artifact/HNuhxxTJ8W2zGr2vfHwTg1
  - `hoje-site.html`, `grimorio-site.html` (site, menu de cima com aba Tarô e botão de tema após "Nova entrada")
  - `hoje-app.html`, `nova-entrada-app.html` (app, menu de baixo com 5 abas: Hoje, Diário, Grimório, Tarô, Sabbaths)
- **Tokens no código (já aplicados):**
  - `frontend/src/styles/tokens.css` → importado no `main.tsx`
  - `frontend/tailwind.tokens.js` → `tailwind.config.js` com `theme: { extend: yule }`
  - fontes no `<head>` de `frontend/index.html`
- **Feito:** tema claro "Dia", com o botão no cabeçalho, no login e no topo da tela Hoje (celular). A escolha fica salva no aparelho.
- **Ainda não feito:** telas de Tarô e Calendário.

### Tasks de front (Fase 1)
- [x] Tokens e fontes no `frontend`
- [x] Componentes base: `Button`, `Input`, `Textarea`, `Card`, `Tag`, `MoonPhase`, `PhaseChip`
- [x] Layouts: `SiteHeader` (desktop) e `AppTabBar` (mobile, 5 abas) trocando por breakpoint
- [x] Telas: Hoje, Nova entrada, Grimório (lista e ficha)
