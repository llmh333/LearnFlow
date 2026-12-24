-- R9 (D81, D83): Mandarin Chinese, switched off until its first units are reviewed (like English in
-- V50). Voice and speech recognition use zh-CN.
INSERT INTO language (code, name, enabled, speech_locale)
VALUES ('zh', 'Chinese', false, 'zh-CN');
