package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import java.util.List;

/** A placement test for a whole course (D32): the kana and words of every unfinished lesson. */
public record CourseTestResponse(
        String courseKey,
        String title,
        int passScore,
        List<KanaResponse> kana,
        List<WordItemResponse> words) {}
