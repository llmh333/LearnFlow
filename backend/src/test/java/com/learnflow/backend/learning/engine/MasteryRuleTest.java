package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.srs.domain.CardState;
import org.junit.jupiter.api.Test;

class MasteryRuleTest {

    @Test
    void noCard_isNotStarted() {
        assertThat(MasteryRule.of(null, 0)).isEqualTo(Mastery.NOT_STARTED);
    }

    @Test
    void cardsNotInReview_areLearning() {
        assertThat(MasteryRule.of(CardState.NEW, 0)).isEqualTo(Mastery.LEARNING);
        assertThat(MasteryRule.of(CardState.RELEARNING, 0.01)).isEqualTo(Mastery.LEARNING);
    }

    @Test
    void reviewCards_areFamiliarThenMasteredAtThreeWeeks() {
        assertThat(MasteryRule.of(CardState.REVIEW, 20.9)).isEqualTo(Mastery.FAMILIAR);
        assertThat(MasteryRule.of(CardState.REVIEW, 21)).isEqualTo(Mastery.MASTERED);
    }
}
