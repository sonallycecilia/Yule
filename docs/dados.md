# Modelo de dados

Um banco PostgreSQL (`yule`) com **um schema por microsserviço**. Quem cria as tabelas é o Flyway, a partir de `backend/services/<serviço>/src/main/resources/db/migration/`. Para mudar uma tabela, crie um arquivo novo `V2__descricao.sql`. Nunca edite uma migration que já rodou.

Convenções:
- Ids são `UUID`, gerados pelo serviço. A exceção é `calendar.sabbats`, que é semeada pela migration.
- Datas e horas são `TIMESTAMPTZ` (gravadas em UTC). Datas sem horário, como a data de um ritual, são `DATE`.
- Os enums são gravados como texto (`VARCHAR`), com os mesmos valores que aparecem na API.
- `user_id` existe em todas as tabelas de dados do usuário, e toda consulta filtra por ele.
- Linhas tracejadas nos diagramas são referências por id entre serviços, sem chave estrangeira.

## Visão entre serviços

```mermaid
erDiagram
    AUTH_USERS ||--o{ DIARY_ENTRIES : "user_id"
    AUTH_USERS ||--o{ GRIMOIRE_ITEMS : "user_id"
    AUTH_USERS ||--o{ CALENDAR_RITUALS : "user_id"
    AUTH_USERS ||--o{ DIARY_READINGS : "user_id"
    DIARY_ENTRIES }o..o{ GRIMOIRE_ITEMS : "entry_grimoire_refs (cita)"
    CALENDAR_RITUALS }o..o| DIARY_ENTRIES : "entry_id"
```

---

## Schema `auth` (auth-service)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "tem"
    users {
        uuid id PK
        varchar email UK "minúsculas"
        varchar password_hash "BCrypt"
        varchar display_name
        timestamptz created_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        char token_hash UK "SHA-256 do token"
        timestamptz expires_at
        timestamptz revoked_at "null = ainda vale"
        timestamptz created_at
    }
```

| Tabela.coluna | Significado |
|---|---|
| `users.password_hash` | A senha nunca é guardada; só o hash BCrypt. |
| `refresh_tokens.token_hash` | Só o hash do refresh token. O token em si existe apenas com o cliente. |
| `refresh_tokens.revoked_at` | Preenchido no logout ou quando o token é trocado em `/auth/refresh`. |

---

## Schema `diary` (diary-service)

```mermaid
erDiagram
    entries ||--o{ entry_tags : ""
    tags ||--o{ entry_tags : ""
    entries ||--o{ entry_grimoire_refs : "cita"
    entries {
        uuid id PK
        uuid user_id
        timestamptz entry_date "momento da entrada"
        varchar title
        text content
        varchar mood "CALMA | INTUITIVA | CANSADA | INQUIETA | RADIANTE"
        varchar moon_phase "calculado"
        varchar moon_sign "calculado"
        float moon_illumination "calculado, 0 a 1"
        timestamptz created_at
        timestamptz updated_at
    }
    tags {
        uuid id PK
        uuid user_id
        varchar name "minúsculas; único por usuário"
    }
    entry_tags {
        uuid entry_id PK, FK
        uuid tag_id PK, FK
    }
    entry_grimoire_refs {
        uuid entry_id PK, FK
        uuid grimoire_item_id PK "id no grimoire-service"
    }
```

| Coluna | Valores |
|---|---|
| `moon_phase` | `NOVA`, `CRESCENTE`, `QUARTO_CRESCENTE`, `GIBOSA_CRESCENTE`, `CHEIA`, `GIBOSA_MINGUANTE`, `QUARTO_MINGUANTE`, `MINGUANTE` |
| `moon_sign` | `ARIES`, `TOURO`, `GEMEOS`, `CANCER`, `LEAO`, `VIRGEM`, `LIBRA`, `ESCORPIAO`, `SAGITARIO`, `CAPRICORNIO`, `AQUARIO`, `PEIXES` |

- As três colunas `moon_*` são calculadas a partir de `entry_date` sempre que a entrada é criada ou alterada.
- As tags são criadas automaticamente quando aparecem numa entrada pela primeira vez.

### Diário do tarô (`V2__tarot_readings.sql`)

```mermaid
erDiagram
    readings ||--|{ reading_cards : ""
    readings {
        uuid id PK
        uuid user_id
        timestamptz reading_date "momento da tiragem"
        varchar spread "id da tiragem no front (cruz-celta)"
        varchar question
        text notes
        boolean with_reversed
        varchar shuffles "jeitos de embaralhar, separados por vírgula"
        varchar moon_phase "calculado"
        varchar moon_sign "calculado"
        float moon_illumination "calculado, 0 a 1"
        timestamptz created_at
        timestamptz updated_at
    }
    reading_cards {
        uuid reading_id PK, FK
        int position PK "1 a N"
        varchar card_code "ar00…ar21, wa/cu/sw/pe01…14"
        boolean reversed
    }
```

- `readings` tem índice em `(user_id, reading_date)`, para o histórico; `reading_cards` tem índice em `card_code`, para `GET /readings?card=`.
- As cartas de uma tiragem são apagadas junto com ela (`ON DELETE CASCADE`) e não mudam depois de salvas.
- `shuffles` guarda `ALEATORIO`, `INTERCALAR`, `POR_CIMA`, `CORTAR` ou `LAVAR` em ordem (ex.: `INTERCALAR,CORTAR`).
- As colunas `moon_*` têm os mesmos valores das entradas e são calculadas a partir de `reading_date` ao salvar.

---

## Schema `grimoire` (grimoire-service)

```mermaid
erDiagram
    items ||--o{ item_links : "from_item_id"
    items ||--o{ item_links : "to_item_id"
    files |o--o{ items : "image_file_id"
    items {
        uuid id PK
        uuid user_id
        varchar type "CRISTAL | ERVA | TAROT | DEIDADE | RITUAL | CORRESPONDENCIA | CROCHE"
        varchar name
        varchar summary "uma linha"
        text notes "anotações livres"
        jsonb properties "lista de {label, value}"
        uuid image_file_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    item_links {
        uuid id PK
        uuid user_id
        uuid from_item_id FK
        uuid to_item_id FK
        timestamptz created_at
    }
    files {
        uuid id PK
        uuid user_id
        varchar original_name
        varchar content_type "image/jpeg | png | webp | gif"
        bigint size_bytes
        varchar storage_path "relativo a FILES_DIR"
        timestamptz created_at
    }
```

- `items.properties` é `jsonb` porque cada tipo de ficha tem campos diferentes. Um cristal tem Elemento, Astro e Chakra; uma carta de tarô tem Arcano e Signo. Exemplo: `[{"label":"Elemento","value":"Ar"},{"label":"Chakra","value":"Coronário"}]`.
- `item_links` guarda a ligação uma vez só, mas a API mostra a ligação nas duas fichas. Ligar A→B e depois B→A dá erro 409. Ao apagar uma ficha, as ligações dela somem junto (`ON DELETE CASCADE`).
- Os arquivos de imagem ficam no volume Docker `files` (`/data/files/<user_id>/<file_id>`). No banco fica só o registro.

---

## Schema `calendar` (calendar-service)

```mermaid
erDiagram
    sabbats {
        smallint id PK
        varchar slug "nome em minúsculas; único por hemisfério"
        varchar name
        varchar hemisphere "SUL | NORTE"
        varchar kind "FIXO | SOLAR"
        smallint month "se FIXO"
        smallint day "se FIXO"
        float solar_longitude "se SOLAR: 0, 90, 180, 270"
        varchar description
        text meaning "cópia de sabbat_content.meaning"
    }
    sabbat_correspondences {
        varchar slug PK "mesmo slug de sabbats.slug"
        varchar category PK "colors | herbs | crystals | symbols | practices"
        smallint position PK "1, 2, 3… na categoria"
        text value "um item; observação opcional entre parênteses"
    }
    sabbat_content {
        varchar name PK "mesmo nome de sabbats.name"
        text also_called "separados por vírgula"
        text themes "separados por vírgula"
        text meaning "parágrafos separados por linha em branco"
        text colors "um item por linha"
        text herbs "um item por linha"
        text crystals "um item por linha"
        text symbols "um item por linha"
        text practices "um item por linha"
        text journal_prompt
    }
    day_items {
        uuid id PK
        uuid user_id
        date day
        uuid item_id "ficha no grimoire-service (sem FK)"
        varchar note "até 300"
        timestamptz created_at
    }
    sabbat_notes {
        uuid id PK
        uuid user_id
        varchar sabbat_name "mesmo nome de sabbat_content.name"
        text text
        timestamptz created_at
        timestamptz updated_at
    }
    rituals {
        uuid id PK
        uuid user_id
        varchar name
        date ritual_date
        varchar intention
        text materials
        text notes
        uuid entry_id "entrada no diary-service (opcional)"
        timestamptz created_at
        timestamptz updated_at
    }
```

`sabbats` traz as **regras** da Roda do Ano, semeadas pela migration. A data de cada ano é calculada na hora:

| Hemisfério sul | Regra | Data em 2026 |
|---|---|---|
| Lughnasadh | fixo 1º/fev | 2026-02-01 |
| Mabon | Sol a 0° (equinócio de março) | 2026-03-20 |
| Samhain | fixo 1º/mai | 2026-05-01 |
| Yule | Sol a 90° (solstício de junho) | 2026-06-21 |
| Imbolc | fixo 1º/ago | 2026-08-01 |
| Ostara | Sol a 180° (equinócio de setembro) | 2026-09-22 |
| Beltane | fixo 31/out | 2026-10-31 |
| Litha | Sol a 270° (solstício de dezembro) | 2026-12-21 |

O hemisfério norte tem os mesmos 8 sabbats com as datas trocadas. Para usá-lo, passe `?hemisphere=NORTE` nas rotas de calendário.

`sabbat_content` guarda o **texto** de cada sabbat (significado e correspondências). É igual nos dois hemisférios, por isso a chave é o nome, sem FK para `sabbats`. Um item de lista pode terminar com uma observação entre parênteses, como "Artemísia (sonhos e intuição)", que a API devolve separada em `note`. A fonte é `docs/conteudo/sabbats.md`: depois de editar o arquivo, rode `npm run sabbats:seed`, que gera uma migration nova com `INSERT … ON CONFLICT DO UPDATE`. Não escreva esses INSERTs à mão.

`sabbats.slug` é o nome em minúsculas (`litha`), igual nos dois hemisférios (`UNIQUE (slug, hemisphere)`), e é o que vai na URL de `GET /sabbats/{slug}`. Essa rota lê o significado de `sabbats.meaning` e as correspondências de `sabbat_correspondences`, uma linha por item, com `position` guardando a ordem do texto. As duas são **cópias derivadas** de `sabbat_content`: a V6 as preencheu a partir dela, e cada migration gerada pelo `npm run sabbats:seed` termina com o mesmo bloco SQL que as ressincroniza. Por isso elas nunca são editadas à parte; mude o `.md` e gere a migration.

`sabbat_notes` guarda a nota pessoal de cada conta sobre um sabbat ("Minhas percepções"), no máximo uma por conta e sabbat (`UNIQUE (user_id, sabbat_name)`). O texto base em `sabbat_content` nunca muda por causa da nota.

`day_items` guarda as fichas do grimório que a pessoa colocou em cada dia da aba Calendário, com uma nota curta opcional. Uma ficha aparece no máximo uma vez por dia (`UNIQUE (user_id, day, item_id)`). `item_id` é só o UUID da ficha: o calendar-service não chama o grimoire-service; o front junta os nomes com `GET /grimoire` e esconde as fichas que não existem mais.

## Acessar o banco

Com o `docker compose` rodando, o banco fica em `localhost:5433`, banco `yule`. O usuário administrador e a senha vêm do `.env`; os padrões de desenvolvimento são `yule_admin` / `admin_dev`.

```bash
docker compose exec postgres psql -U yule_admin -d yule
\dn                      -- lista os schemas
\dt diary.*              -- tabelas do diário
SELECT * FROM calendar.sabbats WHERE hemisphere = 'SUL';
```
