package com.learnflow.backend.curriculum.engine;

/** How a learned word is asked in review (D73). */
public enum WordQuestions {
    /** Typed in its reading (kana), plus written form to reading for words with kanji. */
    READING,
    /** Typed in its spelling, from the meaning or from the audio. */
    SPELLING,
    /**
     * Typed in its Pinyin from the written form, or the written form picked from the meaning (D84).
     */
    PINYIN
}
