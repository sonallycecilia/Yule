-- diary-service · schema "diary"
-- user_id e grimoire_item_id apontam para dados de OUTROS serviços (auth e grimoire),
-- por isso não têm FOREIGN KEY: cada microsserviço é dono só das próprias tabelas.

CREATE TABLE entries (
    id                 UUID             PRIMARY KEY,
    user_id            UUID             NOT NULL,
    entry_date         TIMESTAMPTZ      NOT NULL,             -- momento a que a entrada se refere
    title              VARCHAR(200)     NOT NULL,
    content            TEXT             NOT NULL,
    mood               VARCHAR(20),                           -- CALMA | INTUITIVA | CANSADA | INQUIETA | RADIANTE
    moon_phase         VARCHAR(20)      NOT NULL,             -- calculado a partir de entry_date
    moon_sign          VARCHAR(20)      NOT NULL,             -- calculado a partir de entry_date
    moon_illumination  DOUBLE PRECISION NOT NULL,             -- 0 a 1
    created_at         TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ      NOT NULL DEFAULT now()
);

CREATE INDEX idx_entries_user_date ON entries (user_id, entry_date DESC);

CREATE TABLE tags (
    id       UUID        PRIMARY KEY,
    user_id  UUID        NOT NULL,
    name     VARCHAR(40) NOT NULL,                            -- sempre em minúsculas
    CONSTRAINT uq_tags_user_name UNIQUE (user_id, name)
);

CREATE TABLE entry_tags (
    entry_id  UUID NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
    tag_id    UUID NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (entry_id, tag_id)
);

-- Fichas do grimório citadas na entrada ("Citado no diário" na tela da ficha)
CREATE TABLE entry_grimoire_refs (
    entry_id          UUID NOT NULL REFERENCES entries (id) ON DELETE CASCADE,
    grimoire_item_id  UUID NOT NULL,
    PRIMARY KEY (entry_id, grimoire_item_id)
);

CREATE INDEX idx_entry_grimoire_refs_item ON entry_grimoire_refs (grimoire_item_id);
