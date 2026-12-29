package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.srs.dto.response.GrammarQuestionResponse;
import java.util.List;

/**
 * What a unit placement test asks about (D113): everything its lessons teach, and a ready cloze for
 * the examples of its grammar points.
 */
public record UnitTestResponse(
        String courseKey,
        String unitKey,
        String title,
        int passScore,
        List<LessonContentResponse> lessons,
        List<GrammarQuestionResponse> grammarQuestions) {}
