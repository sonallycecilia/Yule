# Yule

Diário lunar e grimório pessoal. Você registra o dia sob a Lua, guarda conhecimento sobre cristais, ervas, tarô e rituais, e acompanha a Roda do Ano (hemisfério sul). Funciona como **site** e como **app Android**, com um único backend.

## O que já funciona

- **Conta:** criar conta, entrar e sair. A sessão fica salva no aparelho por 30 dias e é renovada a cada uso.
- **Hoje:** Lua do dia (fase, signo, iluminação), próximas fases, próximo sabbat, escrita rápida no diário e últimas entradas.
- **Diário:** escrever, ler, editar e apagar entradas; filtrar por tag e fase da Lua. Cada entrada guarda sozinha a fase e o signo da Lua.
- **Grimório:** fichas de cristais, ervas, tarô, deidades, rituais e correspondências, com foto, propriedades e anotações; busca; ligar fichas entre si; ver em quais entradas a ficha foi citada.
- **Temas:** Noite (escuro, padrão) e Dia (claro). A escolha fica salva no aparelho.

Ainda não feito: telas de **Calendário** e **Tarô**, app Android gerado (`mobile/android`). O deploy (site no GitHub Pages, API numa VM com HTTPS) está descrito em [docs/deploy.md](docs/deploy.md).

## Estrutura

```text
Yule/
├─ backend/                  Kotlin + Spring Boot 4 · microsserviços
│  ├─ services/
│  │  ├─ auth-service/       contas e tokens (JWT)
│  │  ├─ diary-service/      entradas do diário e tags
│  │  ├─ grimoire-service/   fichas, ligações, imagens
│  │  └─ calendar-service/   Lua de hoje, calendário, sabbats, rituais
│  ├─ libs/
│  │  ├─ common/             segurança, erros, paginação, Swagger (usado por todos)
│  │  └─ lunar/              cálculo da Lua e do Sol (com testes)
│  ├─ database/init/         cria um schema e um usuário por serviço no Postgres
│  ├─ gateway/nginx.conf     API Gateway: /api/* → serviços, / → frontend
│  └─ Dockerfile             imagem de qualquer serviço (--build-arg SERVICE=…)
├─ frontend/                 React + TypeScript + Vite + Tailwind (site e telas do app)
├─ mobile/                   Capacitor: empacota o frontend como app Android
├─ docs/                     arquitetura, dados, API, design system, telas de referência
├─ scripts/                  yule.mjs (npm start/stop) e smoke-test.mjs (teste da API)
├─ package.json              atalhos: npm start, npm stop, npm run logs…
├─ docker-compose.yml        sobe tudo
├─ .env.example              modelo de variáveis (só é preciso fora do seu computador)
└─ .claude/CLAUDE.md         instruções para o Claude Code neste projeto
```

## Rodar (um comando)

Pré-requisitos: **Docker Desktop** e **Node 18+**. Na pasta do projeto:

```bash
npm start
```

O comando:

1. abre o Docker Desktop, se ele estiver fechado;
2. sobe o banco, os serviços e o site, recompilando só o que mudou;
3. espera tudo responder;
4. abre o site no navegador.

A primeira vez leva alguns minutos, porque baixa e compila tudo. Depois disso, leva cerca de 30 segundos.

Na primeira vez, clique em **Criar uma conta**. Cada conta tem o próprio diário e grimório, que começam vazios.

| Comando | O que faz |
| --- | --- |
| `npm start` | sobe tudo e abre o navegador |
| `npm stop` | para tudo (os dados continuam salvos) |
| `npm run status` | mostra se cada serviço está no ar |
| `npm run logs` | acompanha os logs de todos os serviços (Ctrl+C para sair) |
| `npm run test:api` | testa a API inteira |

O script fica em [scripts/yule.mjs](scripts/yule.mjs). Ele só chama o `docker compose`, então os comandos manuais abaixo continuam valendo.

## Rodar com Docker (manual)

```bash
docker compose up -d --build  # a primeira vez demora alguns minutos (baixa dependências e compila)
docker compose ps             # espere todos ficarem "healthy" (cerca de 1 minuto)
```

Depois abra <http://localhost:8080>.

Em desenvolvimento não é preciso ter `.env`: o `docker-compose.yml` já tem senhas padrão. Fora do seu computador, copie `.env.example` para `.env` e troque as senhas.

> **Atenção:** o Postgres grava as senhas só na **primeira** vez que o volume é criado. Se você criar ou mudar o `.env` depois que o banco já existe, os serviços não conseguem entrar no banco. Para recomeçar com as senhas novas, rode `docker compose down -v`. Isso **apaga todos os dados**. Depois rode `docker compose up -d` de novo.

| Endereço | O quê |
| --- | --- |
| <http://localhost:8080> | o site |
| <http://localhost:8080/api/...> | a API |
| <http://localhost:8080/api/docs/> | Swagger de cada serviço |
| `localhost:5433` | Postgres para DBeaver ou psql: banco `yule`, usuário `yule_admin`, senha `admin_dev` (as senhas padrão de desenvolvimento) |

```bash
docker compose ps                       # estado e saúde de cada container
docker compose logs -f diary-service    # logs de um serviço
node scripts/smoke-test.mjs             # testa a API inteira (precisa do Node 18+)
docker compose up -d --build            # depois de mudar o código: recompila e reinicia o que mudou
docker compose down                     # para tudo (os dados ficam nos volumes)
docker compose down -v                  # para tudo e APAGA banco e imagens enviadas
```

## Desenvolvimento

### Frontend (com recarga automática)

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173; /api vai para o gateway em :8080
npm run typecheck
npm run build
```

O frontend chama a API de verdade, então o backend precisa estar no ar (`docker compose up -d`). Na primeira vez, crie uma conta na tela de entrada. O login em `localhost:5173` é separado do login em `localhost:8080`, porque o navegador guarda a sessão por endereço. As contas são as mesmas. O código que fala com a API fica em `frontend/src/api/`.

### Backend

Requer JDK 21. Não precisa instalar o Gradle, o wrapper (`gradlew`) baixa sozinho.

```bash
cd backend
./gradlew build                                     # compila tudo e roda os testes
./gradlew :libs:lunar:test                          # testes de um módulo
./gradlew :libs:lunar:test --tests "*solstício*"    # um teste específico
./gradlew :services:diary-service:bootRun           # roda um serviço fora do Docker (porta 8082)
```

Para rodar um serviço fora do Docker, deixe o Postgres no ar com `docker compose up -d postgres`. As portas locais são: auth 8081, diary 8082, grimoire 8083, calendar 8084.

### App Android

Veja [mobile/README.md](mobile/README.md).

## Documentação

- [docs/arquitetura.md](docs/arquitetura.md): como as peças se encaixam e por quê
- [docs/dados.md](docs/dados.md): tabelas de cada serviço, com diagramas
- [docs/api/](docs/api/README.md): cada rota, com exemplos de requisição e resposta
- [docs/design-system/](docs/design-system/README.md): cores, tipografia, voz
- [docs/yule-planejamento.md](docs/yule-planejamento.md): decisões e tarefas por fase
