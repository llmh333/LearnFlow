package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.srs.domain.Rating;
import org.junit.jupiter.api.Test;

class RatingPolicyTest {

    @Test
    void wrongAnswer_isAgain() {
        assertThat(RatingPolicy.fromAnswer(false, 500)).isEqualTo(Rating.AGAIN);
    }

    @Test
    void correctAnswer_isGood_evenWhenVeryFast() {
        assertThat(RatingPolicy.fromAnswer(true, 300)).isEqualTo(Rating.GOOD);
        assertThat(RatingPolicy.fromAnswer(true, null)).isEqualTo(Rating.GOOD);
    }

    @Test
    void correctButSlow_isHard() {
        assertThat(RatingPolicy.fromAnswer(true, RatingPolicy.SLOW_ANSWER_MS))
                .isEqualTo(Rating.GOOD);
        assertThat(RatingPolicy.fromAnswer(true, RatingPolicy.SLOW_ANSWER_MS + 1))
                .isEqualTo(Rating.HARD);
    }
}
