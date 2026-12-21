-- R8 (D74): the browser voice and speech recognition of each language. English is added switched
-- off; it is enabled once its first units are reviewed (D69).
ALTER TABLE language ADD COLUMN speech_locale VARCHAR(10);
UPDATE language SET speech_locale = 'ja-JP' WHERE code = 'ja';

INSERT INTO language (code, name, enabled, speech_locale)
VALUES ('en', 'English', false, 'en-US');

ALTER TABLE language ALTER COLUMN speech_locale SET NOT NULL;
ALTER TABLE language ADD CONSTRAINT chk_language_speech_locale
    CHECK (speech_locale ~ '^[a-z]{2,3}-[A-Z]{2}$');
