package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class QuestionPickerTest {

    @ParameterizedTest
    @EnumSource(
            value = CardState.class,
            names = {"NEW", "LEARNING", "RELEARNING"})
    void unlearnedCards_areRecognisedBySight(CardState state) {
        assertThat(QuestionPicker.forKana(new Schedule(state, 0, 2.5)))
                .isEqualTo(QuestionType.KANA_TO_ROMAJI);
    }

    @Test
    void youngReviewCards_areAskedByEar() {
        assertThat(QuestionPicker.forKana(new Schedule(CardState.REVIEW, 1, 2.5)))
                .isEqualTo(QuestionType.AUDIO_TO_KANA);
        assertThat(QuestionPicker.forKana(new Schedule(CardState.REVIEW, 5.9, 2.5)))
                .isEqualTo(QuestionType.AUDIO_TO_KANA);
    }

    @Test
    void matureReviewCards_areWritten() {
        assertThat(QuestionPicker.forKana(new Schedule(CardState.REVIEW, 6, 2.5)))
                .isEqualTo(QuestionType.WRITE_KANA);
    }
}
