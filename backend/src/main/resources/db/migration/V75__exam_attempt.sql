-- A finished mock exam (D127). The paper itself is a file; answers are option numbers in question
-- order, 0 for a question left blank.
CREATE TABLE exam_attempt
(
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    exam_key         TEXT        NOT NULL,
    answers          INTEGER[]   NOT NULL,
    language_score   INT         NOT NULL CHECK (language_score BETWEEN 0 AND 120),
    -- Null when the learner left the listening part out.
    listening_score  INT CHECK (listening_score BETWEEN 0 AND 60),
    duration_seconds INT         NOT NULL CHECK (duration_seconds >= 0),
    finished_at      TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_exam_attempt_user ON exam_attempt (user_id, exam_key, finished_at DESC);
