-- One answer to one card. local_date is the day in the user's timezone (D7). No counters live on
-- srs_card; anything like "reviews today" is counted from here.
CREATE TABLE review_log
(
    id                 BIGSERIAL PRIMARY KEY,
    card_id            BIGINT           NOT NULL,
    user_id            BIGINT           NOT NULL,
    reviewed_at        TIMESTAMPTZ      NOT NULL,
    local_date         DATE             NOT NULL,
    question_type      VARCHAR(20)      NOT NULL
        CHECK (question_type IN ('KANA_TO_ROMAJI', 'AUDIO_TO_KANA', 'WRITE_KANA')),
    rating             VARCHAR(5)       NOT NULL CHECK (rating IN ('AGAIN', 'HARD', 'GOOD', 'EASY')),
    prev_interval_days DOUBLE PRECISION NOT NULL CHECK (prev_interval_days >= 0),
    new_interval_days  DOUBLE PRECISION NOT NULL CHECK (new_interval_days >= 0),
    response_ms        INT CHECK (response_ms >= 0),
    -- Composite FK: the log's user always owns the card.
    CONSTRAINT fk_review_log_card_user
        FOREIGN KEY (card_id, user_id) REFERENCES srs_card (id, user_id) ON DELETE CASCADE
);

CREATE INDEX idx_review_log_user_date ON review_log (user_id, local_date);
CREATE INDEX idx_review_log_card ON review_log (card_id);
