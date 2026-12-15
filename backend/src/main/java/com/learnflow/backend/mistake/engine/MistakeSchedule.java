package com.learnflow.backend.mistake.engine;

import java.time.LocalDate;

/**
 * When a mistake comes back and when it is fixed (D61), a small Leitner schedule apart from SM-2. A
 * score below {@value #WRONG_BELOW} is a mistake, due tomorrow. Once due, a score of {@value
 * #FIXED_FROM}+ counts as a fix: the first sends it {@value #FIX_AGAIN_DAYS} days ahead, the second
 * resolves it. A score in between while due brings it back tomorrow. Attempts before the due day do
 * not count, so practising again right away (D59) never clears a mistake. Pure.
 */
public final class MistakeSchedule {

    public static final int WRONG_BELOW = 50;
    public static final int FIXED_FROM = 80;
    public static final int FIX_AGAIN_DAYS = 3;
    public static final int FIXES_TO_RESOLVE = 2;

    private MistakeSchedule() {}

    /**
     * What a mistake becomes after one attempt.
     *
     * @param wrong the attempt was wrong again (counted as one more time wrong)
     * @param dueOn null when resolved
     */
    public record Next(boolean wrong, int fixes, LocalDate dueOn, boolean resolved) {}

    /** Whether a scored attempt is a mistake; a skipped one (null) is not. */
    public static boolean isWrong(Integer score) {
        return score != null && score < WRONG_BELOW;
    }

    /** A new mistake made {@code today}. */
    public static Next first(LocalDate today) {
        return new Next(true, 0, today.plusDays(1), false);
    }

    /**
     * An open mistake after one attempt; null when nothing changes (skipped, or right before it is
     * due).
     */
    public static Next after(int fixes, LocalDate dueOn, Integer score, LocalDate today) {
        if (score == null) {
            return null;
        }
        if (score < WRONG_BELOW) {
            return first(today);
        }
        if (dueOn == null || dueOn.isAfter(today)) {
            return null;
        }
        if (score < FIXED_FROM) {
            return new Next(false, fixes, today.plusDays(1), false);
        }
        int fixed = fixes + 1;
        return fixed >= FIXES_TO_RESOLVE
                ? new Next(false, FIXES_TO_RESOLVE, null, true)
                : new Next(false, fixed, today.plusDays(FIX_AGAIN_DAYS), false);
    }
}
