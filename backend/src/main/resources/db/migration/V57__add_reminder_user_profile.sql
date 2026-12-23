-- R7: an opt-in daily email that nudges a learner who has not studied yet today.
-- reminder_hour is the learner's local hour (0-23); reminder_sent_on keeps it to one email a day.
ALTER TABLE user_profile
    ADD COLUMN reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN reminder_hour SMALLINT NOT NULL DEFAULT 20 CHECK (reminder_hour BETWEEN 0 AND 23),
    ADD COLUMN reminder_sent_on DATE;
