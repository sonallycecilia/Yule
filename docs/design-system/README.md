# Yule — design system

Yule é um diário lunar e grimório pessoal: um lugar para registrar o dia sob a lua, guardar conhecimento sobre cristais, ervas, tarô e rituais, e acompanhar a Roda do Ano (hemisfério sul). Funciona como site e como app no celular (React + Capacitor), no tema escuro **Noite** (padrão, como uma página lida à luz de vela) ou no tema claro **Dia** (como papel de pergaminho).

Esta é uma **primeira versão pequena**, criada sem fontes de marca prévias: cores, tipografia, espaçamento e raios. Componentes, ícones e logo vêm depois.

## Essência

- **Noturno e calmo.** O fundo é o céu; o texto é luar. Nada pisca, nada grita.
- **Íntimo.** É um diário, não um app de produtividade. Espaço generoso, leitura confortável.
- **Ritualístico, não kitsch.** O místico aparece na tipografia serifada, no ouro e na lua — não em emojis, brilhos ou gradientes.

## Voz e conteúdo

- Português, segunda pessoa, tom acolhedor: “Como foi sua noite?”, “Nova entrada”.
- Botões com verbo primeiro, em sentença: “Salvar entrada”, “Adicionar ao grimório”.
- Termos do ofício escritos por extenso e com maiúscula quando são nomes: Lua Cheia, Yule, Samhain, Arcanos Maiores.
- Datas por extenso no diário (“5 de dezembro, Lua Crescente em Áries”); formato curto (05/12) só em listas.
- Evitar: exclamações, urgência, emojis na interface. A fase da lua é desenhada, não digitada como 🌕.

## Fundamentos visuais

### Cor
Dois temas com os **mesmos nomes de token**: **Noite** (padrão) e **Dia**. O tema Dia troca só os valores, então as regras abaixo valem nos dois. No Dia, `noite` é o fundo claro de pergaminho e `luar` é a tinta escura do texto. Nos dois temas, texto passa 4,5:1 sobre as três superfícies, e bordas e o desenho da Lua passam 3:1.

- `noite` é o fundo da página; `noite-elevada` é toda superfície por cima (cards, modais, barra do app). Hierarquia por superfície, não por sombra.
- Texto principal em `luar`; secundário em `nevoa`. Ambos passam 4,5:1 em `noite`, `noite-elevada` e `ametista-suave`.
- `ametista` é a cor da marca: links, foco, item ativo. Texto **sobre** ametista é `noite`.
- `ouro` é a ação principal — no máximo uma por tela (ex.: “Salvar entrada”) — e marca lua cheia e sabbats. Texto sobre ouro é `noite`.
- `salvia` e `brasa` são estados (sucesso/ervas e erro/excluir). Nunca decorativos.
- `linha` só para divisórias; bordas de controles usam `contorno` (3:1).
- `lua` é a cor do disco iluminado no desenho das fases: `luar` no tema Noite e um dourado escuro no Dia, para a Lua continuar visível sobre o fundo claro.

### Tipografia
- **Cormorant Garamond** (serifada, Google Fonts) para títulos: `display`, `titulo`, `subtitulo`. Dá o ar de grimório.
- **Inter** (sans, Google Fonts) para texto e interface: `corpo`, `corpo-pequeno`, `rotulo`. Garante leitura no celular.
- O texto do diário usa `corpo` (16/26) — linhas longas e respiradas. Largura máxima de leitura ~68 caracteres.
- `rotulo` em caixa alta com espaçamento de letra +0,08em para metadados (“LUA CRESCENTE · ÁRIES”).

### Espaço e forma
- Escala `space-1` (4) · `space-2` (8) · `space-4` (16) · `space-8` (32).
- Margem lateral: `space-4` no celular, `space-8` no desktop. Cards com padding `space-4`.
- Raios: `radius-sm` controles, `radius-md` cards, `radius-full` chips de fase e o botão flutuante.
- Alvos de toque com no mínimo 44px de altura (é app).
- Foco: anel de 2px em `ametista` com 2px de folga na cor do fundo.

## Iconografia

Ainda não há conjunto próprio. Até lá: ícones de traço único (estilo Lucide, traço 1.5–1.75, 24px) em `currentColor`, herdando `nevoa` em repouso e `ametista` quando ativos. As fases da lua são desenhadas como dois círculos sobrepostos (disco em `luar` + sombra na cor da superfície), nunca emoji.

## Como usar no código (`frontend`)

Os tokens viram variáveis CSS (`--noite`, `--luar`, `--ouro`, `--space-4`, `--radius-md`…). No Tailwind, mapeie-os no `tailwind.config` (`colors.noite: 'var(--noite)'`, etc.) para usar `bg-noite`, `text-luar`, `rounded-md`. Carregue as fontes do Google Fonts no `index.html`.

## Próximos passos

Componentes para o MVP do diário: Botão, Input/Textarea, Card de entrada, Chip de fase lunar, Tag, Barra de navegação do app.
