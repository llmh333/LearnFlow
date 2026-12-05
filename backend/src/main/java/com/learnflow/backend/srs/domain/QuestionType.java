package com.learnflow.backend.srs.domain;

/** How a card is asked (§4.5). R2 only has kana questions; R3 adds word/kanji types. */
public enum QuestionType {
    /** See a kana, pick its romaji. */
    KANA_TO_ROMAJI(false),
    /** Hear a kana, pick the character. */
    AUDIO_TO_KANA(false),
    /** Watch the stroke order, write it on paper, grade yourself (D21). */
    WRITE_KANA(true);

    private final boolean selfGraded;

    QuestionType(boolean selfGraded) {
        this.selfGraded = selfGraded;
    }

    /** Self-graded questions send a rating; the others send whether the answer was correct. */
    public boolean isSelfGraded() {
        return selfGraded;
    }
}
