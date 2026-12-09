package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.learning.domain.Mastery;

/** One cell of the kana chart: the character and how well the user knows it. */
public record KanaProgressResponse(KanaResponse kana, Mastery mastery) {}
