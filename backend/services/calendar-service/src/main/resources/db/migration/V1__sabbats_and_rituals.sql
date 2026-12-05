-- calendar-service · schema "calendar"

-- Regras da Roda do Ano. A data de cada ano é calculada pelo serviço:
--   kind = FIXO  → sempre no mesmo dia (month/day)
--   kind = SOLAR → quando o Sol atinge solar_longitude (0 = equinócio de março, 90 = solstício de junho,
--                  180 = equinócio de setembro, 270 = solstício de dezembro)
CREATE TABLE sabbats (
    id               SMALLINT     PRIMARY KEY,
    name             VARCHAR(40)  NOT NULL,
    hemisphere       VARCHAR(5)   NOT NULL,         -- SUL | NORTE
    kind             VARCHAR(5)   NOT NULL,         -- FIXO | SOLAR
    month            SMALLINT,
    day              SMALLINT,
    solar_longitude  DOUBLE PRECISION,
    description      VARCHAR(120) NOT NULL,
    CONSTRAINT ck_sabbat_rule CHECK (
        (kind = 'FIXO' AND month IS NOT NULL AND day IS NOT NULL AND solar_longitude IS NULL) OR
        (kind = 'SOLAR' AND solar_longitude IS NOT NULL AND month IS NULL AND day IS NULL)
    )
);

INSERT INTO sabbats (id, name, hemisphere, kind, month, day, solar_longitude, description) VALUES
    -- Hemisfério sul (padrão do Yule)
    (1,  'Lughnasadh', 'SUL',   'FIXO',  2,    1,    NULL, 'Primeira colheita'),
    (2,  'Mabon',      'SUL',   'SOLAR', NULL, NULL, 0,    'Equinócio de outono'),
    (3,  'Samhain',    'SUL',   'FIXO',  5,    1,    NULL, 'Ano-novo das bruxas'),
    (4,  'Yule',       'SUL',   'SOLAR', NULL, NULL, 90,   'Solstício de inverno'),
    (5,  'Imbolc',     'SUL',   'FIXO',  8,    1,    NULL, 'Despertar da luz'),
    (6,  'Ostara',     'SUL',   'SOLAR', NULL, NULL, 180,  'Equinócio de primavera'),
    (7,  'Beltane',    'SUL',   'FIXO',  10,   31,   NULL, 'Festa do fogo'),
    (8,  'Litha',      'SUL',   'SOLAR', NULL, NULL, 270,  'Solstício de verão'),
    -- Hemisfério norte
    (11, 'Imbolc',     'NORTE', 'FIXO',  2,    1,    NULL, 'Despertar da luz'),
    (12, 'Ostara',     'NORTE', 'SOLAR', NULL, NULL, 0,    'Equinócio de primavera'),
    (13, 'Beltane',    'NORTE', 'FIXO',  5,    1,    NULL, 'Festa do fogo'),
    (14, 'Litha',      'NORTE', 'SOLAR', NULL, NULL, 90,   'Solstício de verão'),
    (15, 'Lughnasadh', 'NORTE', 'FIXO',  8,    1,    NULL, 'Primeira colheita'),
    (16, 'Mabon',      'NORTE', 'SOLAR', NULL, NULL, 180,  'Equinócio de outono'),
    (17, 'Samhain',    'NORTE', 'FIXO',  10,   31,   NULL, 'Ano-novo das bruxas'),
    (18, 'Yule',       'NORTE', 'SOLAR', NULL, NULL, 270,  'Solstício de inverno');

CREATE TABLE rituals (
    id           UUID         PRIMARY KEY,
    user_id      UUID         NOT NULL,
    name         VARCHAR(120) NOT NULL,
    ritual_date  DATE         NOT NULL,
    intention    VARCHAR(300) NOT NULL DEFAULT '',
    materials    TEXT         NOT NULL DEFAULT '',
    notes        TEXT         NOT NULL DEFAULT '',
    entry_id     UUID,                              -- entrada do diário relacionada (diary-service), opcional
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_rituals_user_date ON rituals (user_id, ritual_date);
