package com.learnflow.backend.practice.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.engine.SkillScorer.Total;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PracticePickerTest {

    @Test
    void neverPractised_comeFirstInCourseOrder() {
        Map<Long, Total> totals = Map.of(1L, new Total(10, 1));
        assertThat(PracticePicker.pick(List.of(1L, 4L, 2L, 3L), totals, 3))
                .containsExactly(4L, 2L, 3L);
    }

    @Test
    void thenTheLowestAverage_thenTheFewestAttempts() {
        Map<Long, Total> totals =
                Map.of(
                        1L, new Total(180, 2),
                        2L, new Total(50, 1),
                        3L, new Total(100, 2),
                        4L, new Total(150, 3));
        assertThat(PracticePicker.pick(List.of(1L, 2L, 3L, 4L), totals, 4))
                .containsExactly(2L, 3L, 4L, 1L);
    }

    @Test
    void duplicatesCountOnce_andFewerCandidatesThanTheSessionIsFine() {
        assertThat(PracticePicker.pick(List.of(7L, 7L, 8L), Map.of(), PracticePicker.DEFAULT_SIZE))
                .containsExactly(7L, 8L);
        assertThat(PracticePicker.pick(List.of(), Map.of(), PracticePicker.DEFAULT_SIZE)).isEmpty();
    }
}
