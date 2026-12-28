-- One browser that agreed to show study reminders (Web Push). A browser has one endpoint, so when
-- another account subscribes on the same browser the row moves to that account.
CREATE TABLE push_subscription
(
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    endpoint   VARCHAR(1000) NOT NULL UNIQUE,
    -- The browser's public key and shared secret, base64url: messages are encrypted for it.
    p256dh     VARCHAR(100)  NOT NULL,
    auth       VARCHAR(40)   NOT NULL,
    created_at TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_push_subscription_user ON push_subscription (user_id, created_at);
