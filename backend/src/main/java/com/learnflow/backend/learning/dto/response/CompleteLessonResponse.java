package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.learning.domain.LessonState;

/** Result of finishing a lesson. */
public record CompleteLessonResponse(
        String lessonKey,
        LessonState state,
        int score,
        /** Review cards created by this completion (0 when the lesson was already done). */
        int newCards,
        String nextLessonKey) {}
