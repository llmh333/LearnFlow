package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.LessonStatus;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class LessonUnlockerTest {

    private static final List<Long> LESSONS = List.of(1L, 2L, 3L, 4L);

    @Test
    void noProgress_opensOnlyTheFirstLesson() {
        assertThat(LessonUnlocker.states(LESSONS, Map.of()))
                .containsExactly(
                        Map.entry(1L, LessonState.AVAILABLE),
                        Map.entry(2L, LessonState.LOCKED),
                        Map.entry(3L, LessonState.LOCKED),
                        Map.entry(4L, LessonState.LOCKED));
    }

    @Test
    void doneLessons_openTheNextOne() {
        Map<Long, LessonState> states =
                LessonUnlocker.states(
                        LESSONS, Map.of(1L, LessonStatus.COMPLETED, 2L, LessonStatus.TESTED_OUT));

        assertThat(states)
                .containsExactly(
                        Map.entry(1L, LessonState.COMPLETED),
                        Map.entry(2L, LessonState.TESTED_OUT),
                        Map.entry(3L, LessonState.AVAILABLE),
                        Map.entry(4L, LessonState.LOCKED));
    }

    @Test
    void startedLesson_doesNotOpenTheNextOne() {
        assertThat(LessonUnlocker.states(LESSONS, Map.of(1L, LessonStatus.STARTED)).get(2L))
                .isEqualTo(LessonState.LOCKED);
    }

    @Test
    void lessonDoneAfterAGap_staysDoneButLaterOnesWaitForTheGap() {
        Map<Long, LessonState> states =
                LessonUnlocker.states(LESSONS, Map.of(3L, LessonStatus.COMPLETED));

        assertThat(states.get(2L)).isEqualTo(LessonState.LOCKED);
        assertThat(states.get(3L)).isEqualTo(LessonState.COMPLETED);
        assertThat(states.get(4L)).isEqualTo(LessonState.AVAILABLE);
    }
}
