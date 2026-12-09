package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.engine.StreakCalculator.Streak;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

class StreakCalculatorTest {

    /** A Wednesday. */
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 9);

    private static Set<LocalDate> daysAgo(int... offsets) {
        return Arrays.stream(offsets).mapToObj(TODAY::minusDays).collect(Collectors.toSet());
    }

    @Test
    void noStudy_isZero() {
        assertThat(StreakCalculator.compute(Set.of(), TODAY))
                .isEqualTo(new Streak(0, false, false));
    }

    @Test
    void consecutiveDaysIncludingToday() {
        assertThat(StreakCalculator.compute(daysAgo(0, 1, 2), TODAY).current()).isEqualTo(3);
        assertThat(StreakCalculator.compute(daysAgo(0, 1, 2), TODAY).studiedToday()).isTrue();
    }

    @Test
    void notStudiedYetToday_keepsYesterdaysStreak() {
        Streak streak = StreakCalculator.compute(daysAgo(1, 2, 3), TODAY);

        assertThat(streak.current()).isEqualTo(3);
        assertThat(streak.studiedToday()).isFalse();
    }

    @Test
    void oneMissedDay_isBridgedByTheWeeksFreeze() {
        // Studied Mon, missed Tue, studied today (Wed).
        Streak streak = StreakCalculator.compute(daysAgo(0, 2), TODAY);

        assertThat(streak.current()).isEqualTo(2);
        assertThat(streak.freezeUsedThisWeek()).isTrue();
    }

    @Test
    void missedYesterdayAndNotYetToday_isStillAliveThanksToTheFreeze() {
        assertThat(StreakCalculator.compute(daysAgo(2, 3), TODAY).current()).isEqualTo(2);
    }

    @Test
    void twoMissedDaysInARow_breakTheStreak() {
        assertThat(StreakCalculator.compute(daysAgo(0, 3, 4), TODAY).current()).isEqualTo(1);
    }

    @Test
    void secondMissedDayInTheSameWeek_breaksTheStreak() {
        // Today Wed studied, Tue missed (freeze), Mon studied, Sun is last week... use a later
        // week:
        LocalDate sunday = LocalDate.of(2026, 12, 13);
        Set<LocalDate> days =
                Set.of(
                        sunday,
                        sunday.minusDays(2), // Fri
                        sunday.minusDays(4), // Wed
                        sunday.minusDays(5)); // Tue
        // Sat missed (freeze used for this week), Thu missed again in the same week: stop at Fri.
        assertThat(StreakCalculator.compute(days, sunday).current()).isEqualTo(2);
    }

    @Test
    void eachIsoWeekHasItsOwnFreeze() {
        // Monday Dec 7 and Sunday Dec 6 sit in different ISO weeks.
        LocalDate monday = LocalDate.of(2026, 12, 7);
        Set<LocalDate> days =
                Set.of(
                        monday,
                        monday.minusDays(2), // Sat Dec 5 (missed Sun Dec 6: last week's freeze)
                        monday.minusDays(4)); // Thu Dec 3 (missed Fri Dec 4: same week → break)
        assertThat(StreakCalculator.compute(days, monday).current()).isEqualTo(2);
        assertThat(StreakCalculator.compute(days, monday).freezeUsedThisWeek()).isFalse();
    }
}
