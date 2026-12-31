-- The learner's current 7-day AI window (D99). It opens at their first valid answer and is reused
-- for the next window; ai_usage keeps the history per day.
CREATE TABLE ai_usage_week
(
    user_id    BIGINT PRIMARY KEY REFERENCES app_user (id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL,
    call_count INT         NOT NULL CHECK (call_count > 0)
);
