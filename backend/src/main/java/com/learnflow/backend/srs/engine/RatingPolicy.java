package com.learnflow.backend.srs.engine;

import com.learnflow.backend.srs.domain.Rating;

/**
 * Turns a multiple-choice answer into an SM-2 rating (D22). Never {@code EASY}: with four options a
 * guess is right 25% of the time, and an automatic {@code EASY} would push the card too far out.
 */
public final class RatingPolicy {

    /** Correct but slower than this counts as {@code HARD}. */
    public static final int SLOW_ANSWER_MS = 8_000;

    private RatingPolicy() {}

    public static Rating fromAnswer(boolean correct, Integer responseMs) {
        if (!correct) {
            return Rating.AGAIN;
        }
        return responseMs != null && responseMs > SLOW_ANSWER_MS ? Rating.HARD : Rating.GOOD;
    }
}
