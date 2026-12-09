-- R3 (D25): word and han-character questions join the kana ones.
ALTER TABLE review_log DROP CONSTRAINT review_log_question_type_check;
ALTER TABLE review_log
    ADD CONSTRAINT review_log_question_type_check CHECK (question_type IN (
        'KANA_TO_ROMAJI', 'AUDIO_TO_KANA', 'WRITE_KANA',
        'WORD_TO_MEANING', 'AUDIO_TO_MEANING', 'MEANING_TO_KANA', 'WORD_TO_READING',
        'KANJI_TO_MEANING', 'KANJI_TO_READING'));
