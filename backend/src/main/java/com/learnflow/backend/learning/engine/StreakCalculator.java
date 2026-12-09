package com.learnflow.backend.learning.engine;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

/**
 * Streak with an automatic weekly freeze (D30). Pure.
 *
 * <ul>
 *   <li>A day counts when the learner studied (any lesson, test or review that day).
 *   <li>Counting starts today if today is studied, otherwise yesterday: not having studied yet
 *       today never breaks the streak.
 *   <li>A missed day is bridged by a freeze when the day before it was studied and its ISO week
 *       (Monday–Sunday) has not used a freeze yet. Frozen days keep the chain but do not count.
 * </ul>
 */
public final class StreakCalculator {

    /** How far back the streak is followed; older days are not loaded. */
    public static final int MAX_LOOKBACK_DAYS = 400;

    private StreakCalculator() {}

    public record Streak(int current, boolean studiedToday, boolean freezeUsedThisWeek) {}

    public static Streak compute(Set<LocalDate> studiedDays, LocalDate today) {
        boolean studiedToday = studiedDays.contains(today);
        Set<LocalDate> frozenWeeks = new HashSet<>();
        LocalDate day = studiedToday ? today : today.minusDays(1);
        LocalDate oldest = today.minusDays(MAX_LOOKBACK_DAYS);
        int count = 0;
        while (!day.isBefore(oldest)) {
            if (studiedDays.contains(day)) {
                count++;
            } else if (studiedDays.contains(day.minusDays(1)) && frozenWeeks.add(weekOf(day))) {
                // Bridged by this week's freeze.
            } else {
                break;
            }
            day = day.minusDays(1);
        }
        return new Streak(count, studiedToday, count > 0 && frozenWeeks.contains(weekOf(today)));
    }

    private static LocalDate weekOf(LocalDate day) {
        return day.with(DayOfWeek.MONDAY);
    }
}
