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

    @ParameterizedTest
    @EnumSource(
            value = CardState.class,
            names = {"NEW", "LEARNING", "RELEARNING"})
    void unlearnedWords_askTheMeaningBySight(CardState state) {
        assertThat(QuestionPicker.forWord(new Schedule(state, 0, 2.5), true, false, 0))
                .isEqualTo(QuestionType.WORD_TO_MEANING);
    }

    @Test
    void youngReviewWords_askTheMeaningByEar() {
        assertThat(QuestionPicker.forWord(new Schedule(CardState.REVIEW, 3, 2.5), true, false, 1))
                .isEqualTo(QuestionType.AUDIO_TO_MEANING);
    }

    @Test
    void matureWordsWithKanji_alternateBetweenTypingAndPickingTheReading() {
        Schedule mature = new Schedule(CardState.REVIEW, 10, 2.5);

        assertThat(QuestionPicker.forWord(mature, true, false, 4))
                .isEqualTo(QuestionType.MEANING_TO_KANA);
        assertThat(QuestionPicker.forWord(mature, true, false, 5))
                .isEqualTo(QuestionType.WORD_TO_READING);
    }

    @Test
    void matureKanaOnlyWords_areAlwaysTyped() {
        Schedule mature = new Schedule(CardState.REVIEW, 10, 2.5);

        assertThat(QuestionPicker.forWord(mature, false, false, 4))
                .isEqualTo(QuestionType.MEANING_TO_KANA);
        assertThat(QuestionPicker.forWord(mature, false, false, 5))
                .isEqualTo(QuestionType.MEANING_TO_KANA);
    }

    @ParameterizedTest
    @EnumSource(
            value = CardState.class,
            names = {"NEW", "LEARNING", "RELEARNING"})
    void unlearnedKanji_askTheMeaning(CardState state) {
        assertThat(QuestionPicker.forHanCharacter(new Schedule(state, 0, 2.5)))
                .isEqualTo(QuestionType.KANJI_TO_MEANING);
    }

    @Test
    void reviewKanji_askAReading() {
        assertThat(QuestionPicker.forHanCharacter(new Schedule(CardState.REVIEW, 1, 2.5)))
                .isEqualTo(QuestionType.KANJI_TO_READING);
    }

    @Test
    void grammar_clozeWhileLearning_andYoungReviews() {
        assertThat(QuestionPicker.forGrammar(new Schedule(CardState.NEW, 0, 2.5), true, 1))
                .isEqualTo(QuestionType.GRAMMAR_CLOZE);
        assertThat(QuestionPicker.forGrammar(new Schedule(CardState.REVIEW, 5.9, 2.5), true, 1))
                .isEqualTo(QuestionType.GRAMMAR_CLOZE);
    }

    @Test
    void matureGrammar_alternatesWithRebuilding() {
        Schedule mature = new Schedule(CardState.REVIEW, 6, 2.5);
        assertThat(QuestionPicker.forGrammar(mature, true, 1))
                .isEqualTo(QuestionType.GRAMMAR_BUILD);
        assertThat(QuestionPicker.forGrammar(mature, true, 2))
                .isEqualTo(QuestionType.GRAMMAR_CLOZE);
    }

    @Test
    void grammarWithoutACloze_isRebuilt() {
        assertThat(QuestionPicker.forGrammar(new Schedule(CardState.NEW, 0, 2.5), false, 0))
                .isEqualTo(QuestionType.GRAMMAR_BUILD);
    }

    @Test
    void spelledWord_learnedLate_alternatesTypingFromMeaningAndFromAudio() {
        Schedule mature = new Schedule(CardState.REVIEW, 10, 2.5);
        assertThat(QuestionPicker.forWord(mature, true, true, 4))
                .isEqualTo(QuestionType.MEANING_TO_SPELLING);
        assertThat(QuestionPicker.forWord(mature, true, true, 5))
                .isEqualTo(QuestionType.AUDIO_TO_SPELLING);
        assertThat(QuestionPicker.forWord(new Schedule(CardState.REVIEW, 3, 2.5), true, true, 5))
                .isEqualTo(QuestionType.AUDIO_TO_MEANING);
        assertThat(QuestionPicker.forWord(new Schedule(CardState.NEW, 0, 2.5), true, true, 5))
                .isEqualTo(QuestionType.WORD_TO_MEANING);
    }
}
