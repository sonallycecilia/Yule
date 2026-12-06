-- calendar-service · schema "calendar"

-- Fichas do grimório colocadas num dia do calendário (aba Calendário), com uma nota curta opcional.
-- item_id é o id da ficha no grimoire-service: referência por UUID, sem FK (cada serviço tem o seu schema).
CREATE TABLE day_items (
    id          UUID          PRIMARY KEY,
    user_id     UUID          NOT NULL,
    day         DATE          NOT NULL,
    item_id     UUID          NOT NULL,
    note        VARCHAR(300)  NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_day_item UNIQUE (user_id, day, item_id)
);

CREATE INDEX idx_day_items_user_day ON day_items (user_id, day);
