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
GET    /sabbats/{slug}?year=&hemisphere=  um sabbat: data, significado e correspondências por categoria (público)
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
- [x] Tarô: as 78 cartas do Rider-Waite-Smith (imagens de 1909 e textos de Waite, de 1910, em domínio público) em `/tarot` (filtro por Arcanos Maiores e naipe, busca por nome e palavra-chave) e `/tarot/:carta` (imagem, palavras-chave, "Na imagem", "Significado", "Invertida", cartas vizinhas). Fonte do texto em `docs/conteudo/tarot.md`, gerada para `frontend/src/data/tarot.json` por `npm run tarot:gerar`; imagens em `frontend/public/img/tarot/`. "Criar ficha da carta" abre `/grimorio/nova?tipo=taro&carta=` já preenchida, e a ficha de Tarô sem foto mostra a imagem da carta. Testes em `tests/telas/tarot.spec.mjs`
- [x] Tarô: tela de referência (`docs/telas/tarot-site.html` e `tarot-app.html`, temas Noite e Dia): lista dividida em Arcanos Maiores e Arcanos Menores (um bloco por naipe, com o elemento), e o menu expansível "Naipes" com os quatro naipes (no site, aninhado na lateral; no app, um chip que abre os naipes em 2×2). A página real segue a tela; os testes de lista em `tests/telas/tarot.spec.mjs` rodam contra as duas
- [x] Tarô: página de tiragens em `/tarot/tiragens`: as tiragens (Carta do dia, Passado/presente/futuro com Conselho, Lua nova, Lua cheia, Cruz Celta) no menu lateral, e no centro a escolhida com o baralho, a mesa desenhada e o que cada posição pergunta; guias Cartas e Tiragens abaixo do nome da aba Tarô. Testes em `tests/telas/tiragens.spec.mjs` (só a página real; ainda sem tela de referência)
- [x] Tarô: sorteio das tiragens (`src/lib/sorteio.ts`: Fisher-Yates com `crypto.getRandomValues` sem viés, invertidas meio a meio e opcionais): embaralhar abre o monte inteiro virado para baixo, e você escolhe as cartas arrastando cada uma até um lugar da mesa (ou tocando nela), depois vira uma a uma; a leitura sobrevive a recarregar a página. Testes em `tests/telas/tiragens.spec.mjs`
- [x] Tarô: seção "Significados" abaixo das posições (`Significados` em `components/MesaTarot.tsx`): cada carta virada aparece com a imagem, a posição em que caiu, as palavras-chave e o texto de pé ou invertida, na tiragem em andamento e na tiragem guardada no diário. Testes em `tests/telas/tiragens.spec.mjs`
- [x] Tarô: cinco jeitos de embaralhar, cada um com botão e gesto na mesa (Aleatório, Intercalar, Por cima, Cortar, Lavar na mesa), em `src/lib/sorteio.ts`; o corte é feito à mão (você escolhe a altura tocando ou arrastando, até três montes, a ordem de juntar e quais montes girar); o monte guarda a ordem entre embaralhamentos e leituras, e as invertidas vêm do gesto. Testes de unidade em `tests/unidade/sorteio.test.mjs` (`npm run test:unidade`)
- [x] Tarô: diário do tarô, a guia "Diário" ao lado de Tiragens: com as cartas viradas, a tiragem se guarda (`POST /readings` no diary-service: cartas por posição, invertidas, jeitos de embaralhar, pergunta, anotações e a Lua calculada no servidor; tabelas `diary.readings` e `diary.reading_cards`, migration `V2__tarot_readings.sql`). Histórico em `/tarot/diario` (filtro por tiragem) e a tiragem guardada em `/tarot/diario/:id` (mesa de frente, pergunta e anotações editáveis, apagar). Testes em `tests/telas/diario-tarot.spec.mjs` e no smoke test

### Fase 3 — Calendário e rituais
- [x] Tabelas `sabbats` (seed da Roda do Ano, sul e norte) e `rituals`
- [x] Endpoint `/calendar` e `/sabbats`
- [x] CRUD de rituais ligado a entradas
- [x] Front: Roda do Ano na aba Sabbaths, em `/sabbats` (antes `/calendario`, que hoje redireciona) (roda, lista do ano, próximo sabbat, seletor de ano e de hemisfério salvo no aparelho)
- [x] Testes do sistema em `tests/` (Playwright): critérios de aceite contra as telas de referência e a página real
- [x] Front: "Céu do mês" como barra lateral do site em todas as telas (recolhível pela seta na faixa do topo, alinhada ao cabeçalho; largura ajustável arrastando a borda, de 400 a 640px; escolhas salvas no aparelho; no celular fica no fim da aba Sabbaths): grade do mês (fases, sabbats, rituais, as fichas do grimório colocadas nos dias e as entradas do diário, com os mesmos dados da aba Calendário: `/calendar/items` + `/grimoire` + `/entries?from=&to=`; a entrada é um anel em `luar`, também na legenda) e lista das transições do céu (fases com signo e hora, Sol mudando de signo, eclipses, Mercúrio/Vênus/Marte retrógrados), com detalhe do dia escolhido, onde também aparecem as entradas do dia ("Do diário") e dá para colocar e tirar fichas
- [x] Aba Calendário (`/calendario`): painel do dia em cima (céu daquele dia e fichas do grimório colocadas nele; tabela `day_items`, rotas `/calendar/items`) e, embaixo, a grade do mês com quadrados 1×1 (Lua, sabbats, transições do céu, rituais e fichas). A barra lateral continua visível.
- [x] Telas de referência do Calendário (`docs/telas/calendario-site.html` e `calendario-app.html`, temas Noite e Dia): grade com fases, sabbats, transições do céu, rituais, fichas e entradas do diário; painel do dia com o céu, "Do diário", "Do grimório" e o formulário de colocar ficha. Os testes de `tests/telas/calendario.spec.mjs` rodam contra elas e contra a página real
- [x] Front: entradas do diário no calendário mensal (`GET /entries?from=&to=`, com um dia de folga em cada ponta e todas as páginas; cada entrada vai para o dia pela hora local). No site, o título no quadrado do dia; no celular, um anel em `luar`; no `aria-label`, "Entrada do diário: título". No painel do dia, "Do diário" com link para `/diario/:id`, hora e humor, mensagem quando não há entradas, carregando e erro, e "Escrever sobre este dia" (`/nova-entrada?data=AAAA-MM-DD`, a entrada fica ao meio-dia daquele dia). O painel segue a tela de referência: duas colunas no site, o dia (céu e diário) e o grimório (lista e formulário)
- [x] Conteúdo dos 8 sabbats: significado e correspondências (`docs/conteudo/sabbats.md`)
- [x] Seed do conteúdo dos sabbats na migration (H3): tabela `sabbat_content`, rota `GET /sabbats/content`, gerado por `npm run sabbats:seed`; V6 com `slug` e `meaning` em `sabbats`, tabela `sabbat_correspondences` e rota `GET /sabbats/{slug}?year=&hemisphere=` (404 para slug desconhecido)
- [x] Front: camada de API dos sabbats (H4): tipos `Sabbat`/`SabbatDetail` em `types.ts`, `calendarApi.sabbats`/`calendarApi.sabbat` em `endpoints.ts`, hooks `useSabbats(year, hemisphere)` e `useSabbat(slug, year, hemisphere)` em `queries.ts` (`staleTime: Infinity`)
- [x] Preferência de hemisfério (H5): sul por padrão, salva no `localStorage` (`yule.hemisferio`, `src/lib/hemisphere.ts`), sincronizada entre abas, seletor Sul/Norte na Roda do Ano; testes em `tests/telas/hemisferio.spec.mjs`
- [x] Front: setinha em cada sabbat da lista da Roda do Ano, que abre o significado e as correspondências
- [x] Nota pessoal por sabbat ("Minhas percepções"): tabela `sabbat_notes`, rotas `/sabbats/notes`, editor no fim do painel de cada sabbat

### Fase 4 — App e produção
- [x] Capacitor configurado em `mobile/`
- [ ] `npx cap add android` e gerar APK
- [x] Dockerfiles (backend e frontend) + Compose
- [x] Compose de produção (`docker-compose.prod.yml`): HTTPS com Caddy na frente do gateway, segredos no `.env`, sem porta do gateway nem do Postgres exposta; CORS por `CORS_ALLOWED_ORIGINS`; Swagger fechado; limite de tentativas em login/cadastro (429)
- [x] Workflow do GitHub Pages para o site (`.github/workflows/pages.yml`), passo a passo em `docs/deploy.md`
- [ ] Deploy no servidor (VM) e primeira publicação no Pages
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
  - `calendario-site.html`, `calendario-app.html` (aba Calendário em dezembro de 2026, hoje = 5; app já com as 6 abas, incluindo Calendário): grade do mês com fases, sabbats, transições do céu, rituais, fichas e **entradas do diário** (no app, anel em `luar`; no site, o título com o ícone de livro; no `aria-label`, "Entrada do diário: título"), e o painel do dia com o céu, "Do diário" (entradas com hora e humor, link "Escrever sobre este dia"), "Do grimório" e o formulário de colocar ficha. No site, o painel tem duas colunas: o dia (céu e diário) e o grimório (lista e formulário). A página real já segue esta tela; em `tests/telas/calendario.spec.mjs`, os testes que usam os dados fixos da tela rodam só nela, e a página real tem testes próprios para as entradas
  - `tarot-site.html`, `tarot-app.html` (aba Tarô): busca, grupos (Todas, Arcanos Maiores e o botão "Naipes", que abre e fecha o menu com Paus, Copas, Espadas e Ouros) e as 78 cartas divididas em Arcanos Maiores e nos quatro naipes. As imagens vêm de `frontend/public/img/tarot/`, então abra o arquivo de dentro do repositório
- **Tokens no código (já aplicados):**
  - `frontend/src/styles/tokens.css` → importado no `main.tsx`
  - `frontend/tailwind.tokens.js` → `tailwind.config.js` com `theme: { extend: yule }`
  - fontes no `<head>` de `frontend/index.html`
- **Feito:** tema claro "Dia", com o botão no cabeçalho, no login e no topo da tela Hoje (celular). A escolha fica salva no aparelho.

### Tasks de front (Fase 1)
- [x] Tokens e fontes no `frontend`
- [x] Componentes base: `Button`, `Input`, `Textarea`, `Card`, `Tag`, `MoonPhase`, `PhaseChip`
- [x] Layouts: `SiteHeader` (desktop) e `AppTabBar` (mobile, 5 abas) trocando por breakpoint
- [x] Telas: Hoje, Nova entrada, Grimório (lista e ficha)
