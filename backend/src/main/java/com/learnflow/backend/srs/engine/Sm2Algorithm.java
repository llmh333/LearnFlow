package com.learnflow.backend.srs.engine;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.Rating;

/**
 * Simplified SM-2 over the card's state (D12, D14): no review counters are stored, so the first and
 * second steps are told apart by the state and the current interval instead. Pure and
 * deterministic.
 *
 * <ul>
 *   <li>{@code AGAIN}: back to a 10-minute step ({@code LEARNING} for unlearned cards, {@code
 *       RELEARNING} for cards that were in review).
 *   <li>Passing an unlearned or relearning card: graduates to {@code REVIEW} with 1 day ({@code
 *       EASY}: 4 days).
 *   <li>Passing a card in review: 1 day → 6 days, then the interval times the ease factor; {@code
 *       HARD} grows by 1.2× only, {@code EASY} gets an extra 1.3× bonus.
 * </ul>
 */
public final class Sm2Algorithm {

    public static final double MIN_EASE_FACTOR = 1.3;
    public static final double STEP_DAYS = 10.0 / (24 * 60);
    static final double GRADUATING_DAYS = 1;
    static final double EASY_GRADUATING_DAYS = 4;
    static final double SECOND_INTERVAL_DAYS = 6;
    static final double HARD_MULTIPLIER = 1.2;
    static final double EASY_BONUS = 1.3;

    private Sm2Algorithm() {}

    public static Schedule next(Schedule current, Rating rating) {
        double ease = Math.max(MIN_EASE_FACTOR, current.easeFactor() + easeDelta(rating));
        if (rating == Rating.AGAIN) {
            CardState state =
                    current.state() == CardState.REVIEW || current.state() == CardState.RELEARNING
                            ? CardState.RELEARNING
                            : CardState.LEARNING;
            return new Schedule(state, STEP_DAYS, ease);
        }
        if (current.state() != CardState.REVIEW) {
            double days = rating == Rating.EASY ? EASY_GRADUATING_DAYS : GRADUATING_DAYS;
            return new Schedule(CardState.REVIEW, days, ease);
        }
        return new Schedule(
                CardState.REVIEW, reviewInterval(current.intervalDays(), rating, ease), ease);
    }

    private static double reviewInterval(double interval, Rating rating, double ease) {
        return switch (rating) {
            case HARD -> Math.max(GRADUATING_DAYS, interval * HARD_MULTIPLIER);
            case GOOD ->
                    interval < SECOND_INTERVAL_DAYS && interval <= GRADUATING_DAYS
                            ? SECOND_INTERVAL_DAYS
                            : interval * ease;
            case EASY -> Math.max(SECOND_INTERVAL_DAYS, interval * ease) * EASY_BONUS;
            case AGAIN -> throw new IllegalStateException("handled above");
        };
    }

    private static double easeDelta(Rating rating) {
        return switch (rating) {
            case AGAIN -> -0.20;
            case HARD -> -0.15;
            case GOOD -> 0.0;
            case EASY -> 0.15;
        };
    }
}
