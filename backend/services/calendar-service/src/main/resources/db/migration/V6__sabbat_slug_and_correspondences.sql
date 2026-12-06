-- calendar-service · schema "calendar"

-- Slug, significado e correspondências por sabbat (rota GET /sabbats/{slug}).
--
-- slug: nome em minúsculas ("litha"), usado na URL. É o mesmo nos dois hemisférios, por isso único por
-- (slug, hemisphere).
--
-- meaning e sabbat_correspondences são DERIVADOS de sabbat_content, que continua sendo a fonte
-- (gerada de docs/conteudo/sabbats.md por `npm run sabbats:seed`). O bloco "sincroniza" abaixo é o mesmo
-- que o script acrescenta a cada migration de conteúdo nova, para as três tabelas nunca divergirem.

ALTER TABLE sabbats ADD COLUMN slug VARCHAR(40);
ALTER TABLE sabbats ADD COLUMN meaning TEXT;           -- parágrafos separados por linha em branco
UPDATE sabbats SET slug = lower(name);
ALTER TABLE sabbats ALTER COLUMN slug SET NOT NULL;
ALTER TABLE sabbats ADD CONSTRAINT uq_sabbat_slug UNIQUE (slug, hemisphere);

-- Um item por linha, na ordem do texto. category: colors | herbs | crystals | symbols | practices.
-- value pode terminar com uma observação entre parênteses, ex.: "Artemísia (sonhos e intuição)".
CREATE TABLE sabbat_correspondences (
    slug      VARCHAR(40)  NOT NULL,   -- mesmo slug de sabbats.slug
    category  VARCHAR(20)  NOT NULL,
    value     TEXT         NOT NULL,
    position  SMALLINT     NOT NULL,   -- 1, 2, 3… dentro da categoria
    PRIMARY KEY (slug, category, position)
);

-- sincroniza sabbats.meaning e sabbat_correspondences a partir de sabbat_content
UPDATE sabbats s SET meaning = c.meaning FROM sabbat_content c WHERE c.name = s.name;
DELETE FROM sabbat_correspondences;
INSERT INTO sabbat_correspondences (slug, category, value, position)
SELECT lower(c.name), x.category, trim(t.value), t.ord::SMALLINT
FROM sabbat_content c
CROSS JOIN LATERAL (VALUES ('colors', c.colors), ('herbs', c.herbs), ('crystals', c.crystals),
                           ('symbols', c.symbols), ('practices', c.practices)) AS x(category, list)
CROSS JOIN LATERAL unnest(string_to_array(x.list, E'\n')) WITH ORDINALITY AS t(value, ord)
WHERE trim(t.value) <> '';

ALTER TABLE sabbats ALTER COLUMN meaning SET NOT NULL;
