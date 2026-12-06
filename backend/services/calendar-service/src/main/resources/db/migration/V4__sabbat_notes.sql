-- calendar-service · schema "calendar"

-- Nota pessoal de cada conta sobre um sabbat ("Minhas percepções"). Uma por conta e sabbat.
-- O texto base (sabbat_content) nunca é alterado pela pessoa; a nota fica ao lado dele.
CREATE TABLE sabbat_notes (
    id           UUID         PRIMARY KEY,
    user_id      UUID         NOT NULL,
    sabbat_name  VARCHAR(40)  NOT NULL,         -- mesmo nome de sabbat_content.name
    text         TEXT         NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_sabbat_note UNIQUE (user_id, sabbat_name)
);
