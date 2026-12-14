-- diary-service · schema "diary"
-- Tiragens de tarô salvas no diário do tarô. As cartas e as tiragens (posições) são conteúdo fixo do
-- frontend; aqui ficam só os códigos (ar00…ar21, wa/cu/sw/pe + 01…14) e o id da tiragem (ex.: cruz-celta).

CREATE TABLE readings (
    id                 UUID             PRIMARY KEY,
    user_id            UUID             NOT NULL,
    reading_date       TIMESTAMPTZ      NOT NULL,             -- momento da tiragem
    spread             VARCHAR(40)      NOT NULL,             -- id da tiragem no front: carta-do-dia, cruz-celta…
    question           VARCHAR(500)     NOT NULL DEFAULT '',  -- a pergunta, se houver
    notes              TEXT             NOT NULL DEFAULT '',  -- anotações sobre a leitura
    with_reversed      BOOLEAN          NOT NULL,             -- se as invertidas valiam nesta tiragem
    shuffles           VARCHAR(1000)    NOT NULL DEFAULT '',  -- jeitos de embaralhar usados, em ordem, separados por vírgula
    moon_phase         VARCHAR(20)      NOT NULL,             -- calculado a partir de reading_date
    moon_sign          VARCHAR(20)      NOT NULL,
    moon_illumination  DOUBLE PRECISION NOT NULL,
    created_at         TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ      NOT NULL DEFAULT now()
);

CREATE INDEX idx_readings_user_date ON readings (user_id, reading_date DESC);

-- Uma linha por carta da tiragem, na posição em que caiu (1 = a primeira posição da tiragem).
CREATE TABLE reading_cards (
    reading_id  UUID       NOT NULL REFERENCES readings (id) ON DELETE CASCADE,
    position    INTEGER    NOT NULL,
    card_code   VARCHAR(4) NOT NULL,
    reversed    BOOLEAN    NOT NULL,
    PRIMARY KEY (reading_id, position)
);

CREATE INDEX idx_reading_cards_card ON reading_cards (card_code);
