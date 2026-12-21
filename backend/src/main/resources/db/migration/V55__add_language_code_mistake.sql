-- R8 (D70): the mistake book is scoped to the language the learner studies. Every mistake so far
-- is Japanese: no other language was ever enabled.
ALTER TABLE mistake ADD COLUMN language_code VARCHAR(10) REFERENCES language (code);
UPDATE mistake SET language_code = 'ja';
ALTER TABLE mistake ALTER COLUMN language_code SET NOT NULL;

DROP INDEX idx_mistake_user_due;
CREATE INDEX idx_mistake_user_language_due ON mistake (user_id, language_code, due_on)
    WHERE resolved_at IS NULL;
