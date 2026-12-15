package com.learnflow.backend.mistake.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.mistake.engine.MistakeSchedule.Next;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class MistakeScheduleTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    @Test
    void isWrong_below50_skippedIsNot() {
        assertThat(MistakeSchedule.isWrong(49)).isTrue();
        assertThat(MistakeSchedule.isWrong(50)).isFalse();
        assertThat(MistakeSchedule.isWrong(null)).isFalse();
    }

    @Test
    void first_isDueTomorrow() {
        assertThat(MistakeSchedule.first(TODAY))
                .isEqualTo(new Next(true, 0, TODAY.plusDays(1), false));
    }

    @Test
    void wrongAgain_startsOver_evenBeforeItIsDue() {
        assertThat(MistakeSchedule.after(1, TODAY.plusDays(2), 20, TODAY))
                .isEqualTo(new Next(true, 0, TODAY.plusDays(1), false));
    }

    @Test
    void rightBeforeItIsDue_changesNothing() {
        assertThat(MistakeSchedule.after(0, TODAY.plusDays(1), 100, TODAY)).isNull();
        assertThat(MistakeSchedule.after(0, TODAY.plusDays(1), 60, TODAY)).isNull();
    }

    @Test
    void skipped_changesNothing() {
        assertThat(MistakeSchedule.after(0, TODAY, null, TODAY)).isNull();
    }

    @Test
    void closeWhileDue_comesBackTomorrow_keepingItsFixes() {
        assertThat(MistakeSchedule.after(1, TODAY, 65, TODAY))
                .isEqualTo(new Next(false, 1, TODAY.plusDays(1), false));
    }

    @Test
    void firstFix_comesBackInThreeDays() {
        assertThat(MistakeSchedule.after(0, TODAY.minusDays(2), 80, TODAY))
                .isEqualTo(new Next(false, 1, TODAY.plusDays(3), false));
    }

    @Test
    void secondFix_resolves() {
        assertThat(MistakeSchedule.after(1, TODAY, 95, TODAY))
                .isEqualTo(new Next(false, 2, null, true));
    }
}
