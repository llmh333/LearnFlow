-- What the learner paid, for the revenue numbers; 0 for a gift. Periods granted before had no amount.
ALTER TABLE subscription
    ADD COLUMN amount_vnd INT NOT NULL DEFAULT 0 CHECK (amount_vnd >= 0);
ALTER TABLE subscription
    ALTER COLUMN amount_vnd DROP DEFAULT;

-- A payment is an accounting record: deleting the account leaves it, no longer tied to anyone.
ALTER TABLE subscription
    ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE subscription
    DROP CONSTRAINT subscription_user_id_fkey;
ALTER TABLE subscription
    ADD CONSTRAINT subscription_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE SET NULL;
