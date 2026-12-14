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

Em produção o desenho muda um pouco (ver [deploy.md](deploy.md)): o site vai para o **GitHub Pages** e a API roda numa VM com `docker-compose.prod.yml`, onde um **Caddy** faz o HTTPS na frente do gateway e é o único com portas públicas (80/443). Como site e API ficam em domínios diferentes, os serviços liberam CORS só para as origens de `CORS_ALLOWED_ORIGINS` (configurado em `libs/common`, `SecurityConfig`). Lá o Swagger fica desligado e o gateway limita as tentativas de login e cadastro por IP (429).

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

## Tarô

As 78 cartas e as tiragens são conteúdo fixo, igual para todo mundo, então ficam no front e não no banco: o app mostra tudo sem rede. Só as tiragens que você guarda vão para a API (`/readings`, no diary-service).

- **Texto:** `docs/conteudo/tarot.md` é a fonte. `npm run tarot:gerar` (`scripts/tarot-gerar.mjs`) confere o formato e as imagens e reescreve `frontend/src/data/tarot.json`. `--check` só valida e falha se o JSON estiver desatualizado. Nunca edite o JSON à mão.
- **Imagens:** `frontend/public/img/tarot/<código>.webp` (400px, cerca de 70 KB cada). Não ficam em `public/tarot/` porque o nginx do `web` redirecionaria a rota `/tarot` para a pasta.
- **Código:** `src/lib/tarot.ts` (tipos, naipes com elemento e temas, filtros, endereço da carta, propriedades para a ficha), `src/pages/Tarot.tsx` (`TarotLista` e `TarotCarta`) e `NaipeIcon` em `components/icons.tsx`. A lista segue `docs/telas/tarot-{site,app}.html`: seções por Arcanos Maiores e por naipe, e o menu "Naipes" (aberto de saída quando a página abre num naipe, `?grupo=copas`).
- **Tiragens:** `/tarot/tiragens?tiragem=<id>` (`src/pages/Tiragens.tsx`). As tiragens de `src/lib/tiragens.ts` (Carta do dia, Passado/presente/futuro com Conselho, Lua nova, Lua cheia, Cruz Celta) ficam no menu lateral (`tiragens-menu`; chips no celular), e o centro mostra a escolhida (a primeira, se o endereço não disser ou disser uma que não existe): o monte fechado (`baralho`), a mesa com um lugar numerado por posição (`tiragem-mesa`) e a lista "As posições". Cada posição tem nome, o que pergunta e o lugar na mesa, em cartas (`deitada` para a carta que cruza). As páginas Cartas, Tiragens e Diário têm, abaixo do nome "Tarô", as guias `components/TarotGuias.tsx` (`tarot-guias`). A mesa, o verso das cartas e a lista das posições ficam em `components/MesaTarot.tsx`, usados também pela tiragem guardada.
- **Embaralhar:** `src/lib/sorteio.ts`, funções puras, uma por jeito, todas com o acaso vindo de um `Sorteador` (`sorteadorCripto`: `crypto.getRandomValues`, descartando os valores do resto da divisão para não ter viés; nos testes, um sorteador fixo). **Aleatório:** Fisher-Yates, toda ordem com a mesma chance. **Intercalar** (riffle): modelo de Gilbert-Shannon-Reeds, corte binomial perto do meio e as cartas caindo de cada metade com chance proporcional ao que resta nela; umas sete vezes misturam bem. **Por cima** (overhand): blocos de 1 a 10 cartas saem do topo e se empilham, invertendo a ordem dos blocos; mistura pouco. **Cortar:** feito à mão, sem sorteio: `cortarEm(monte, k)` separa as `k` de cima, e `juntar(montes, ordem, girados)` empilha na ordem escolhida (a primeira por cima), com os montes girados entrando invertidos. **Lavar na mesa:** a mesma conta do aleatório, com outro gesto. Com "Cartas invertidas" ligado, as invertidas vêm do gesto: intercalar gira a metade de baixo, no corte você gira o monte que quiser ("Girar"), aleatório e lavar giram cada carta ao acaso, por cima não gira; desligado, nenhuma carta gira e a leitura mostra todas de pé (`comInvertidas`, fixado ao abrir o monte). **O monte guarda a ordem**, como um baralho de verdade: cada jeito mexe no monte como ele está, e ao recomeçar as cartas da mesa voltam para cima dele. Fica em `localStorage` (`yule.tarot.monte`, validado ao ler) entre uma leitura e outra. Testes de unidade em `tests/unidade/sorteio.test.mjs` (`npm run test:unidade`, Node puro).
- **A leitura na página:** os cinco botões ficam no grupo "Embaralhar" (`embaralhar`), ao lado do monte, que mostra quantas vezes foi embaralhado (`vezes`) e anima o gesto de cada jeito (`data-gesto`; 900ms, sem animação com `prefers-reduced-motion`; os botões esperam o gesto terminar). O aviso conta o que o último gesto fez. **Cortar** abre o corte (`corte`, no lugar do monte e dos botões): o monte aparece de lado, 3px por carta (`pilha`), e é um controle deslizante (`role="slider"`): com o mouse, a linha segue o ponteiro e mostra quantas ficam por cima; tocar corta ali, e segurar e arrastar puxa a parte de cima para o lado antes de cortar; no teclado, setas, PageUp/PageDown, Home/End e Enter. As cartas de cima viram um monte à direita, até três montes. "Juntar os montes" pede que você toque nos montes na ordem de juntar (o primeiro fica por cima; "Escolher a ordem de novo" recomeça), e o último toque junta e conta um embaralhamento. Com as invertidas ligadas, cada monte tem "Girar". "Cancelar o corte" deixa o monte como estava. "Abrir o monte" só se habilita depois de embaralhar ao menos uma vez nesta leitura. "Abrir o monte" espalha o monte inteiro na ordem em que está, virado para baixo e sobreposto (`leque`, `carta-do-monte`). Você escolhe as cartas arrastando cada uma até um lugar da mesa (pointer events, então funciona com mouse e com o dedo; o lugar sob a carta se destaca, lugar ocupado não aceita outra e soltar fora devolve a carta; perto da borda da tela a página rola sozinha, porque a Cruz Celta não cabe inteira), ou tocando nela, que vai para o próximo lugar vazio. No teclado o monte aberto é um só ponto de parada: as setas andam, Enter escolhe. No celular a mesa vem antes do monte aberto. Com a tiragem completa o monte se fecha; as cartas da mesa viram ao toque (ou "Virar todas"), e a lista "As posições" mostra o nome de cada carta virada, com link para ela. A leitura em andamento fica em `sessionStorage` (`yule.tarot.leitura`). "Cartas invertidas" é um interruptor no canto de cima, à esquerda, da área da mesa (só antes de abrir o monte e fora do corte), guardado em `localStorage` (`yule.tarot.invertidas`, ligado de saída).
- **Diário do tarô:** com todas as cartas viradas, aparece "Guardar no diário" (`guardar`) com a pergunta e as anotações (é a última seção da página; o texto fica guardado na leitura em andamento, então sobrevivem a recarregar). "Salvar no diário" faz `POST /readings` (spread, cartas por posição, invertidas, os jeitos de embaralhar e a hora em que o monte foi aberto; a Lua é calculada pelo servidor, como nas entradas) e troca o painel por "Ver no diário"; o id salvo fica na leitura, então ela não é salva duas vezes, e Recomeçar abre uma leitura nova. `/tarot/diario` (`src/pages/TarotDiario.tsx`, `TarotDiario`) é o histórico, da mais recente para a mais antiga, com filtro por tiragem (`?tiragem=`) e "Carregar mais": cada item (`tiragem-guardada`) mostra data, tiragem, pergunta, as cartas em miniatura (giradas se invertidas) e a Lua. `/tarot/diario/:id` (`TarotLeituraSalva`, `tiragem-salva`) mostra a mesa com as cartas de frente, as posições com link para cada carta, os jeitos de embaralhar, e deixa editar a pergunta e as anotações (`PUT`; as cartas não mudam) e apagar, com confirmação. Uma tiragem que um dia saia de `lib/tiragens.ts` aparece só como lista de cartas. Testes em `tests/telas/diario-tarot.spec.mjs`.
- **Ligação com o grimório:** pelo nome. A ficha do tipo `TAROT` com o nome de uma carta (sem diferença de acento ou maiúscula) é "a ficha da carta": a página da carta mostra "Abrir minha ficha", e a ficha sem foto mostra a imagem da carta.
- **Origem e licença:** imagens do baralho Rider-Waite-Smith de 1909 (arte de Pamela Colman Smith), das digitalizações em domínio público do Wikimedia Commons; textos traduzidos e adaptados de *The Pictorial Key to the Tarot* (1910), de A. E. Waite, também em domínio público. O crédito aparece no pé das duas páginas.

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
