package com.learnflow.backend.srs.engine;

import com.learnflow.backend.srs.domain.CardState;

/** The scheduling part of a card: what SM-2 reads and writes. */
public record Schedule(CardState state, double intervalDays, double easeFactor) {

    public static final double INITIAL_EASE_FACTOR = 2.5;

    /** A card that has never been answered. */
    public static Schedule fresh() {
        return new Schedule(CardState.NEW, 0, INITIAL_EASE_FACTOR);
    }
}
