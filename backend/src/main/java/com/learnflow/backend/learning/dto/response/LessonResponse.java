package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.learning.domain.LessonState;
import java.util.List;

/** An open lesson ready to play. */
public record LessonResponse(
        String key,
        String title,
        String unitKey,
        String courseKey,
        LessonState state,
        List<KanaResponse> kana) {}
