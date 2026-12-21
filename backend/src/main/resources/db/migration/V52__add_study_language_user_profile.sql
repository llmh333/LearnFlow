-- R8 (D70): the language a learner is studying now; every learning page is scoped to it.
-- Everyone studied Japanese before English existed.
ALTER TABLE user_profile ADD COLUMN study_language_id SMALLINT REFERENCES language (id);
UPDATE user_profile SET study_language_id = (SELECT id FROM language WHERE code = 'ja');
ALTER TABLE user_profile ALTER COLUMN study_language_id SET NOT NULL;
