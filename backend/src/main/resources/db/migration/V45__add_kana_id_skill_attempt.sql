-- D56: kana practice (listening, reading, writing) for learners who have no sentences yet.
-- An attempt is about a sentence, a kana, or neither (a skipped part of a lesson), never both.
ALTER TABLE skill_attempt ADD COLUMN kana_id BIGINT REFERENCES kana (id);
ALTER TABLE skill_attempt
    ADD CONSTRAINT skill_attempt_one_target CHECK (sentence_id IS NULL OR kana_id IS NULL);
