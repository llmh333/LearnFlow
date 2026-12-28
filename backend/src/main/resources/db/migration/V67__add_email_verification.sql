-- When the learner proved the address is theirs; null until then. Studying does not need it.
ALTER TABLE app_user
    ADD COLUMN email_verified_at TIMESTAMPTZ;

-- The emailed 6-digit codes now serve two purposes, so the table gets a name that fits both.
ALTER TABLE password_reset_code
    RENAME TO email_code;
ALTER INDEX idx_password_reset_code_user RENAME TO idx_email_code_user;
ALTER TABLE email_code
    ADD COLUMN purpose VARCHAR(20) NOT NULL DEFAULT 'PASSWORD_RESET'
        CHECK (purpose IN ('PASSWORD_RESET', 'VERIFY_EMAIL'));
ALTER TABLE email_code
    ALTER COLUMN purpose DROP DEFAULT;
