package com.learnflow.backend.srs.engine;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;

/**
 * Picks how a card is asked, easiest first (§4.5, D25). Kana: unlearned cards are recognised by
 * sight, young review cards by ear, and cards that hold for 6+ days are written.
 */
public final class QuestionPicker {

    static final double WRITE_FROM_DAYS = 6;

    private QuestionPicker() {}

    public static QuestionType forKana(Schedule schedule) {
        return switch (schedule.state()) {
            case NEW, LEARNING, RELEARNING -> QuestionType.KANA_TO_ROMAJI;
            case REVIEW ->
                    schedule.intervalDays() < WRITE_FROM_DAYS
                            ? QuestionType.AUDIO_TO_KANA
                            : QuestionType.WRITE_KANA;
        };
    }

    /**
     * Words (D25): recognise the meaning first, then by ear, then recall. Mature cards alternate
     * day by day between typing the reading and, for words written with kanji, picking the reading
     * of the written form.
     *
     * @param variant changes from day to day for one card (e.g. card id + epoch day)
     */
    public static QuestionType forWord(Schedule schedule, boolean writtenWithKanji, long variant) {
        return switch (schedule.state()) {
            case NEW, LEARNING, RELEARNING -> QuestionType.WORD_TO_MEANING;
            case REVIEW -> {
                if (schedule.intervalDays() < WRITE_FROM_DAYS) {
                    yield QuestionType.AUDIO_TO_MEANING;
                }
                yield writtenWithKanji && Math.floorMod(variant, 2) == 1
                        ? QuestionType.WORD_TO_READING
                        : QuestionType.MEANING_TO_KANA;
            }
        };
    }

    /** Kanji: the meaning (with Hán Việt) until it holds, then its readings. */
    public static QuestionType forHanCharacter(Schedule schedule) {
        return schedule.state() == CardState.REVIEW
                ? QuestionType.KANJI_TO_READING
                : QuestionType.KANJI_TO_MEANING;
    }
}
