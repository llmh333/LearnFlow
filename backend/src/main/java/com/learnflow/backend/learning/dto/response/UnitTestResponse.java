package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import java.util.List;

/** What a unit placement test asks about: every kana the unit teaches. */
public record UnitTestResponse(
        String courseKey, String unitKey, String title, int passScore, List<KanaResponse> kana) {}
