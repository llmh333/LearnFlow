package com.learnflow.backend.practice.dto.response;

import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import java.util.List;

/**
 * A practice session (D52): up to five sentences from done lessons. Empty when no done lesson has
 * sentences yet. The client builds the exercises, as in a lesson (D48), and posts the attempts
 * without a lesson key.
 */
public record PracticeResponse(Skill skill, List<SentenceItemResponse> sentences) {}
