-- grimoire-service · schema "grimoire"

CREATE TABLE files (
    id             UUID         PRIMARY KEY,
    user_id        UUID         NOT NULL,
    original_name  VARCHAR(255) NOT NULL,
    content_type   VARCHAR(100) NOT NULL,      -- image/jpeg | image/png | image/webp | image/gif
    size_bytes     BIGINT       NOT NULL,
    storage_path   VARCHAR(500) NOT NULL,      -- caminho relativo dentro de yule.files.dir
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE items (
    id             UUID         PRIMARY KEY,
    user_id        UUID         NOT NULL,
    type           VARCHAR(20)  NOT NULL,      -- CRISTAL | ERVA | TAROT | DEIDADE | RITUAL | CORRESPONDENCIA
    name           VARCHAR(120) NOT NULL,
    summary        VARCHAR(300) NOT NULL DEFAULT '',
    notes          TEXT         NOT NULL DEFAULT '',
    -- Lista livre de propriedades exibidas em cards na ficha, ex.:
    -- [{"label":"Elemento","value":"Ar"},{"label":"Chakra","value":"Coronário"}]
    properties     JSONB        NOT NULL DEFAULT '[]',
    image_file_id  UUID         REFERENCES files (id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_items_user_type ON items (user_id, type);

-- Ligação entre duas fichas. É mostrada nos dois sentidos ("Ligado a").
CREATE TABLE item_links (
    id            UUID        PRIMARY KEY,
    user_id       UUID        NOT NULL,
    from_item_id  UUID        NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    to_item_id    UUID        NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_item_links UNIQUE (from_item_id, to_item_id),
    CONSTRAINT ck_item_links_not_self CHECK (from_item_id <> to_item_id)
);

CREATE INDEX idx_item_links_to ON item_links (to_item_id);
