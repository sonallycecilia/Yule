-- calendar-service · schema "calendar"

-- Texto e correspondências de cada sabbat. Vale para os dois hemisférios, por isso a chave é o nome
-- (o mesmo de sabbats.name). O conteúdo vem de docs/conteudo/sabbats.md e é semeado por migrations
-- geradas com `node scripts/sabbats-seed.mjs`; não escreva os INSERTs à mão.
--
-- Listas guardam um item por linha. Um item pode terminar com uma observação entre parênteses,
-- ex.: "Artemísia (sonhos e intuição)". `meaning` separa os parágrafos com uma linha em branco.
CREATE TABLE sabbat_content (
    name            VARCHAR(40) PRIMARY KEY,
    also_called     TEXT        NOT NULL,   -- separados por vírgula
    themes          TEXT        NOT NULL,   -- separados por vírgula
    meaning         TEXT        NOT NULL,
    colors          TEXT        NOT NULL,
    herbs           TEXT        NOT NULL,
    crystals        TEXT        NOT NULL,
    symbols         TEXT        NOT NULL,
    practices       TEXT        NOT NULL,
    journal_prompt  TEXT        NOT NULL
);
