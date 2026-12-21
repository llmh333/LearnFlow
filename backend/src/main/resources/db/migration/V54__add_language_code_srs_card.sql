-- R8 (D70): reviews are scoped to the language the learner studies. A card's language is the
-- language of its content, kept on the card so due queries need no join into the content tables.
-- Every card so far is Japanese: no other language was ever enabled.
ALTER TABLE srs_card ADD COLUMN language_code VARCHAR(10) REFERENCES language (code);
UPDATE srs_card SET language_code = 'ja';
ALTER TABLE srs_card ALTER COLUMN language_code SET NOT NULL;

DROP INDEX idx_srs_card_user_due;
CREATE INDEX idx_srs_card_user_language_due ON srs_card (user_id, language_code, due_at);
