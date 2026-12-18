package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import java.util.List;

/** One grammar point with its examples, the lessons that teach it and the learner's state (D64). */
public record GrammarPointResponse(
        GrammarItemResponse grammar,
        Mastery mastery,
        List<GrammarLessonResponse> lessons,
        int openMistakes) {

    /** A lesson that teaches the point. */
    public record GrammarLessonResponse(
            String key, String title, String unitTitle, LessonState state) {}
}
