package com.learnflow.backend.practice.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.practice.domain.PracticeSource;
import java.util.List;

/**
 * A practice session (D52, D55): sentences from done lessons, or kana when the chosen source has no
 * sentences (D56; never for speaking). At most one of the lists is non-empty; both are empty when
 * there is nothing to practise. The client builds the exercises, as in a lesson (D48), and posts
 * them to {@code /practice/sessions}.
 */
public record PracticeResponse(
        Skill skill,
        PracticeSource source,
        List<SentenceItemResponse> sentences,
        List<KanaResponse> kana) {}
