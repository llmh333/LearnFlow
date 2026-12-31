-- Paid Pro periods [starts_at, ends_at). A renewal starts where the last period ends, so periods
-- never overlap or leave a gap; scripts/grant-pro.sql writes them.
CREATE TABLE subscription
(
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    starts_at  TIMESTAMPTZ  NOT NULL,
    ends_at    TIMESTAMPTZ  NOT NULL,
    -- The bank transfer it was granted for; unique, so one payment cannot grant twice.
    reference  VARCHAR(100) NOT NULL UNIQUE CHECK (reference <> ''),
    created_at TIMESTAMPTZ  NOT NULL,
    CONSTRAINT chk_subscription_period CHECK (ends_at > starts_at)
);

CREATE INDEX idx_subscription_user ON subscription (user_id, ends_at);
