-- A user's progress on one lesson (D19). Lessons unlock in order; TESTED_OUT means the user skipped
-- the lesson by passing its unit's placement test.
CREATE TABLE lesson_progress
(
    user_id      BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    lesson_id    BIGINT      NOT NULL REFERENCES lesson (id),
    status       VARCHAR(10) NOT NULL CHECK (status IN ('STARTED', 'COMPLETED', 'TESTED_OUT')),
    started_at   TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    score        SMALLINT CHECK (score BETWEEN 0 AND 100),
    PRIMARY KEY (user_id, lesson_id),
    CONSTRAINT chk_lesson_progress_completed_at
        CHECK ((status = 'STARTED') = (completed_at IS NULL)),
    CONSTRAINT chk_lesson_progress_order CHECK (completed_at IS NULL OR completed_at >= started_at)
);
