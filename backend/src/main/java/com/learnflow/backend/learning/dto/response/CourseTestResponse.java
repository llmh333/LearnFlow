package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.srs.dto.response.GrammarQuestionResponse;
import java.util.List;

/**
 * What a whole-course placement test asks about (D32, D114): some unfinished lessons of every unit,
 * others each time, and a ready cloze for the examples of their grammar points.
 */
public record CourseTestResponse(
        String courseKey,
        String title,
        int passScore,
        List<LessonContentResponse> lessons,
        List<GrammarQuestionResponse> grammarQuestions) {}
