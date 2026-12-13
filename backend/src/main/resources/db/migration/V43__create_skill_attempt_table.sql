-- D49: one listening, speaking, reading or writing exercise done in a lesson or a practice
-- session. Reviews are not copied here: their skill follows from review_log.question_type.
CREATE TABLE skill_attempt
(
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    occurred_at TIMESTAMPTZ NOT NULL,
    local_date  DATE        NOT NULL,
    skill       VARCHAR(10) NOT NULL CHECK (skill IN ('LISTENING', 'SPEAKING', 'READING', 'WRITING')),
    lesson_id   BIGINT REFERENCES lesson (id),
    sentence_id BIGINT REFERENCES example_sentence (id),
    score       SMALLINT CHECK (score BETWEEN 0 AND 100),
    skipped     BOOLEAN     NOT NULL,
    CHECK (skipped = (score IS NULL))
);

CREATE INDEX idx_skill_attempt_user_date ON skill_attempt (user_id, local_date);
