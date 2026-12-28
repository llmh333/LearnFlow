-- What a learner tells us from inside the app. Read with SQL for now; there is no admin screen.
CREATE TABLE feedback
(
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    category   VARCHAR(20)   NOT NULL CHECK (category IN ('BUG', 'CONTENT', 'IDEA', 'OTHER')),
    message    VARCHAR(2000) NOT NULL CHECK (length(btrim(message)) > 0),
    -- Path of the page the learner was on, so a wrong lesson can be found.
    page       VARCHAR(200),
    created_at TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_feedback_user ON feedback (user_id, created_at);
CREATE INDEX idx_feedback_created ON feedback (created_at);
