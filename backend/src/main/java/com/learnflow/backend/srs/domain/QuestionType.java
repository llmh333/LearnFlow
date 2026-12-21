package com.learnflow.backend.srs.domain;

/** How a card is asked (§4.5, D25). */
public enum QuestionType {
    /** See a kana, pick its romaji. */
    KANA_TO_ROMAJI(false),
    /** Hear a kana, pick the character. */
    AUDIO_TO_KANA(false),
    /** Watch the stroke order, write it on paper, grade yourself (D21). */
    WRITE_KANA(true),
    /** See a word (furigana shown), pick its meaning. */
    WORD_TO_MEANING(false),
    /** Hear a word, pick its meaning. */
    AUDIO_TO_MEANING(false),
    /** See the meaning, type the reading in kana or romaji (D26). */
    MEANING_TO_KANA(false),
    /** See a word written with kanji (no furigana), pick its reading. */
    WORD_TO_READING(false),
    /** See a kanji, pick its meaning (Hán Việt shown after answering). */
    KANJI_TO_MEANING(false),
    /** See a kanji, pick one of its readings. */
    KANJI_TO_READING(false),
    /**
     * See an example sentence with its grammar part hidden and its meaning, pick the part (D63).
     */
    GRAMMAR_CLOZE(false),
    /** See an example's meaning, put its shuffled pieces back in order (D63). */
    GRAMMAR_BUILD(false),
    /** See the meaning, type the word's spelling (D73, languages with spaces). */
    MEANING_TO_SPELLING(false),
    /** Hear the word, type its spelling (D73, languages with spaces). */
    AUDIO_TO_SPELLING(false);

    private final boolean selfGraded;

    QuestionType(boolean selfGraded) {
        this.selfGraded = selfGraded;
    }

    /** Self-graded questions send a rating; the others send whether the answer was correct. */
    public boolean isSelfGraded() {
        return selfGraded;
    }
}
