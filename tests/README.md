# Testes do sistema

Os critérios de aceite das tarefas viram testes aqui, com [Playwright](https://playwright.dev). A pasta tem o próprio `package.json`, então a raiz continua sem dependências.

## Rodar

```sh
cd tests
npm install          # só na primeira vez
npm run test:telas   # telas de referência (docs/telas), sem servidor
npm run test:web     # a página real; precisa do Yule rodando (npm start)
npm test             # os dois
npm run relatorio    # abre o relatório HTML da última execução
npm run test:unidade # testes de unidade da lógica do front (Node puro, sem servidor nem navegador)
```

Da raiz, `npm run test:telas` e `npm run test:web` fazem o mesmo. Se o PowerShell bloquear o `npm`, use `npm.cmd`.

Os testes usam o Chrome instalado na máquina (`channel: 'chrome'`), então não é preciso baixar navegador. Cada critério roda em quatro projetos, nos dois temas (Noite e Dia):

| Projeto | O que abre | Largura |
| --- | --- | --- |
| `site` | tela de referência `docs/telas/*-site.html` | 1280px |
| `app` | tela de referência `docs/telas/*-app.html` | 440px |
| `web-site` | a página real em `YULE_URL` (padrão `http://localhost:8080`) | 1280px |
| `web-app` | a página real, como celular | 440px |

Na página real, os testes criam uma conta descartável (como o `scripts/smoke-test.mjs`) e entram com ela. Depois de mudar o front, reconstrua o container antes do `test:web`: `docker compose up -d --build web`.

## Organização

- `unidade/`: testes do Node puro (`node --test`) para a lógica do front, como os jeitos de embaralhar (`sorteio.test.mjs`). O Node 24 lê o TypeScript direto.
- `lib/sessao.mjs`: login na página real. Pede um refresh token novo a cada teste, porque ele é de uso único.

- `telas/`: um `*.spec.mjs` por tela de referência de `docs/telas/`, com os critérios de aceite da tarefa.
- `lib/design.mjs`: regras do design system que valem para todas as telas. Só cores dos tokens do tema (lidos de `docs/design-system/tokens.json`), contraste WCAG AA (4,5:1, ou 3:1 para texto grande), alvos de toque de 44×44px e um único botão `ouro`.

## Convenções para as telas

- Cores só por variável de token (`var(--ouro)`). O tema Dia sobrescreve as variáveis em `:root[data-tema="dia"]`, como no front. Qualquer cor escrita à mão no HTML faz o teste falhar.
- Os elementos que os testes procuram têm `data-testid`. A página React correspondente deve usar os mesmos, para que os testes possam rodar contra ela também.
- `data-hoje="AAAA-MM-DD"` na raiz da página fixa a data de "hoje" nas telas de referência. Sem esse atributo, o teste usa a data atual.
