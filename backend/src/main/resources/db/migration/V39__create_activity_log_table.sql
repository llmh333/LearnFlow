-- D29: finished lessons and test-outs, for the streak and minutes studied (with review_log).
-- Reviews are not copied here: review_log already has local_date and response_ms.
CREATE TABLE activity_log
(
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    occurred_at      TIMESTAMPTZ NOT NULL,
    local_date       DATE        NOT NULL,
    activity_type    VARCHAR(10) NOT NULL CHECK (activity_type IN ('LESSON', 'TEST_OUT')),
    lesson_id        BIGINT REFERENCES lesson (id),
    course_id        BIGINT REFERENCES course (id),
    duration_seconds INT         NOT NULL CHECK (duration_seconds BETWEEN 0 AND 3600)
);

CREATE INDEX idx_activity_log_user_date ON activity_log (user_id, local_date);
