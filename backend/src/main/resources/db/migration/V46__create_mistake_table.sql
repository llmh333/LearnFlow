-- D60: the mistake book. An EXERCISE mistake is a sentence or kana scored below 50 in one skill; it
-- comes back in review on due_on (D61) until fixed twice. An AI_CONVERSATION mistake is what the AI
-- found in a conversation: kept for the learner to read, never scheduled (D67).
CREATE TABLE mistake
(
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    source           VARCHAR(20) NOT NULL CHECK (source IN ('EXERCISE', 'AI_CONVERSATION')),
    skill            VARCHAR(10) CHECK (skill IN ('LISTENING', 'SPEAKING', 'READING', 'WRITING')),
    sentence_id      BIGINT REFERENCES example_sentence (id),
    kana_id          BIGINT REFERENCES kana (id),
    grammar_point_id BIGINT REFERENCES grammar_point (id),
    original         TEXT,
    corrected        TEXT,
    explanation      TEXT,
    times_wrong      INT         NOT NULL CHECK (times_wrong >= 1),
    fixes            SMALLINT    NOT NULL CHECK (fixes BETWEEN 0 AND 2),
    first_wrong_at   TIMESTAMPTZ NOT NULL,
    last_wrong_at    TIMESTAMPTZ NOT NULL,
    due_on           DATE,
    resolved_at      TIMESTAMPTZ,
    CONSTRAINT chk_mistake_one_target
        CHECK (num_nonnulls(sentence_id, kana_id, grammar_point_id) <= 1),
    CONSTRAINT chk_mistake_exercise
        CHECK (source <> 'EXERCISE'
            OR (skill IS NOT NULL AND num_nonnulls(sentence_id, kana_id) = 1)),
    CONSTRAINT chk_mistake_ai
        CHECK (source <> 'AI_CONVERSATION' OR (original IS NOT NULL AND corrected IS NOT NULL)),
    -- AI never schedules a review (rule 3, D67).
    CONSTRAINT chk_mistake_only_exercises_due CHECK (source = 'EXERCISE' OR due_on IS NULL),
    CONSTRAINT chk_mistake_resolved_not_due CHECK (resolved_at IS NULL OR due_on IS NULL)
);

-- One open mistake per sentence or kana and skill: a repeat updates it.
CREATE UNIQUE INDEX uq_mistake_open_sentence
    ON mistake (user_id, sentence_id, skill) WHERE sentence_id IS NOT NULL AND resolved_at IS NULL;
CREATE UNIQUE INDEX uq_mistake_open_kana
    ON mistake (user_id, kana_id, skill) WHERE kana_id IS NOT NULL AND resolved_at IS NULL;
CREATE INDEX idx_mistake_user_due ON mistake (user_id, due_on) WHERE resolved_at IS NULL;
