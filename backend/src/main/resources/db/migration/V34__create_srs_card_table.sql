-- One review card of a user (D14, D20). Points straight at global content ("exclusive arc": one
-- real FK per target type, exactly one set). user_word_id joins in R3 together with user_word.
CREATE TABLE srs_card
(
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT           NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    kana_id          BIGINT REFERENCES kana (id),
    word_id          BIGINT REFERENCES word (id),
    han_character_id BIGINT REFERENCES han_character (id),
    grammar_point_id BIGINT REFERENCES grammar_point (id),
    state            VARCHAR(10)      NOT NULL CHECK (state IN ('NEW', 'LEARNING', 'REVIEW', 'RELEARNING')),
    due_at           TIMESTAMPTZ      NOT NULL,
    interval_days    DOUBLE PRECISION NOT NULL CHECK (interval_days >= 0),
    ease_factor      DOUBLE PRECISION NOT NULL CHECK (ease_factor >= 1.3),
    created_at       TIMESTAMPTZ      NOT NULL,
    CONSTRAINT chk_srs_card_one_target
        CHECK (num_nonnulls(kana_id, word_id, han_character_id, grammar_point_id) = 1),
    -- Target for the composite FK from review_log, so a log row can never point at another
    -- user's card.
    CONSTRAINT uq_srs_card_id_user UNIQUE (id, user_id)
);

-- At most one card per user and content item.
CREATE UNIQUE INDEX uq_srs_card_user_kana ON srs_card (user_id, kana_id) WHERE kana_id IS NOT NULL;
CREATE UNIQUE INDEX uq_srs_card_user_word ON srs_card (user_id, word_id) WHERE word_id IS NOT NULL;
CREATE UNIQUE INDEX uq_srs_card_user_han_character
    ON srs_card (user_id, han_character_id) WHERE han_character_id IS NOT NULL;
CREATE UNIQUE INDEX uq_srs_card_user_grammar_point
    ON srs_card (user_id, grammar_point_id) WHERE grammar_point_id IS NOT NULL;

-- Hot query: the user's cards that are due now.
CREATE INDEX idx_srs_card_user_due ON srs_card (user_id, due_at);
