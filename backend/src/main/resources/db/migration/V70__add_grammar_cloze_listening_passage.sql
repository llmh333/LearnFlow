-- Written clozes of a grammar point (D122): an example with its hidden part and the options in
-- brackets, the right one first: "母は弟に野菜を[食べさせ|食べられ|食べたがり]ます。". Empty until the content import.
ALTER TABLE grammar_point
    ADD COLUMN clozes TEXT[] NOT NULL DEFAULT '{}';

-- A passage to listen to before its text is shown (D122).
ALTER TABLE passage
    DROP CONSTRAINT passage_kind_check,
    ADD CONSTRAINT passage_kind_check CHECK (kind IN ('DIALOGUE', 'READING', 'LISTENING'));
