package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.Rating;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class Sm2AlgorithmTest {

    private static Schedule review(double interval, double ease) {
        return new Schedule(CardState.REVIEW, interval, ease);
    }

    @ParameterizedTest
    @EnumSource(
            value = CardState.class,
            names = {"NEW", "LEARNING"})
    void again_onUnlearnedCard_staysLearningWithTenMinuteStep(CardState state) {
        Schedule next = Sm2Algorithm.next(new Schedule(state, 0, 2.5), Rating.AGAIN);

        assertThat(next.state()).isEqualTo(CardState.LEARNING);
        assertThat(next.intervalDays()).isEqualTo(Sm2Algorithm.STEP_DAYS);
        assertThat(next.easeFactor()).isCloseTo(2.3, within(1e-9));
    }

    @ParameterizedTest
    @EnumSource(
            value = CardState.class,
            names = {"REVIEW", "RELEARNING"})
    void again_onLearnedCard_goesToRelearning(CardState state) {
        Schedule next = Sm2Algorithm.next(new Schedule(state, 20, 2.5), Rating.AGAIN);

        assertThat(next.state()).isEqualTo(CardState.RELEARNING);
        assertThat(next.intervalDays()).isEqualTo(Sm2Algorithm.STEP_DAYS);
    }

    @ParameterizedTest
    @EnumSource(
            value = Rating.class,
            names = {"HARD", "GOOD"})
    void passingNewCard_graduatesToOneDay(Rating rating) {
        Schedule next = Sm2Algorithm.next(Schedule.fresh(), rating);

        assertThat(next.state()).isEqualTo(CardState.REVIEW);
        assertThat(next.intervalDays()).isEqualTo(1);
    }

    @Test
    void easyOnNewCard_graduatesToFourDays() {
        Schedule next = Sm2Algorithm.next(Schedule.fresh(), Rating.EASY);

        assertThat(next.intervalDays()).isEqualTo(4);
        assertThat(next.easeFactor()).isCloseTo(2.65, within(1e-9));
    }

    @Test
    void passingRelearningCard_returnsToReviewAtOneDay() {
        Schedule next =
                Sm2Algorithm.next(
                        new Schedule(CardState.RELEARNING, Sm2Algorithm.STEP_DAYS, 2.0),
                        Rating.GOOD);

        assertThat(next.state()).isEqualTo(CardState.REVIEW);
        assertThat(next.intervalDays()).isEqualTo(1);
    }

    @Test
    void good_inReview_goesOneThenSixThenTimesEase() {
        Schedule second = Sm2Algorithm.next(review(1, 2.5), Rating.GOOD);
        Schedule third = Sm2Algorithm.next(second, Rating.GOOD);

        assertThat(second.intervalDays()).isEqualTo(6);
        assertThat(third.intervalDays()).isCloseTo(15, within(1e-9));
    }

    @Test
    void hard_inReview_growsSlowlyAndLowersEase() {
        Schedule next = Sm2Algorithm.next(review(10, 2.5), Rating.HARD);

        assertThat(next.intervalDays()).isCloseTo(12, within(1e-9));
        assertThat(next.easeFactor()).isCloseTo(2.35, within(1e-9));
    }

    @Test
    void hard_onOneDayInterval_neverShrinksBelowOneDay() {
        Schedule next = Sm2Algorithm.next(review(1, 2.5), Rating.HARD);

        assertThat(next.intervalDays()).isCloseTo(1.2, within(1e-9));
    }

    @Test
    void easy_inReview_addsBonus() {
        Schedule next = Sm2Algorithm.next(review(10, 2.5), Rating.EASY);

        assertThat(next.intervalDays()).isCloseTo(10 * 2.65 * 1.3, within(1e-9));
    }

    @ParameterizedTest
    @EnumSource(Rating.class)
    void easeFactor_neverDropsBelowMinimum(Rating rating) {
        Schedule next = Sm2Algorithm.next(review(10, 1.3), rating);

        assertThat(next.easeFactor()).isGreaterThanOrEqualTo(Sm2Algorithm.MIN_EASE_FACTOR);
    }

    @Test
    void repeatedAgain_neverReachesZeroInterval() {
        Schedule s = review(30, 2.5);
        for (int i = 0; i < 10; i++) {
            s = Sm2Algorithm.next(s, Rating.AGAIN);
        }
        s = Sm2Algorithm.next(s, Rating.GOOD);

        assertThat(s.intervalDays()).isEqualTo(1);
        assertThat(s.easeFactor()).isEqualTo(Sm2Algorithm.MIN_EASE_FACTOR);
    }
}
