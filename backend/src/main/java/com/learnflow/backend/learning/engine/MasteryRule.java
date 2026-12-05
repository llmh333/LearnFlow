package com.learnflow.backend.learning.engine;

import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.srs.domain.CardState;

/** Card schedule → how well the item is known. Pure. */
public final class MasteryRule {

    /** An item that holds for three weeks counts as mastered. */
    public static final double MASTERED_FROM_DAYS = 21;

    private MasteryRule() {}

    /**
     * @param state null when the user has no card for the item
     */
    public static Mastery of(CardState state, double intervalDays) {
        if (state == null) {
            return Mastery.NOT_STARTED;
        }
        if (state != CardState.REVIEW) {
            return Mastery.LEARNING;
        }
        return intervalDays >= MASTERED_FROM_DAYS ? Mastery.MASTERED : Mastery.FAMILIAR;
    }
}
