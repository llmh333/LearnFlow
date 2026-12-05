package com.learnflow.backend.srs.engine;

import com.learnflow.backend.srs.domain.QuestionType;

/**
 * Picks how a kana card is asked, easiest first (§4.5): unlearned cards are recognised by sight,
 * young review cards by ear, and cards that already hold for 6+ days are written.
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
}
