package com.learnflow.backend.practice.dto.response;

import com.learnflow.backend.curriculum.dto.response.PassageResponse;

/**
 * A dialogue to role-play (D57). {@code bestScore} is the average, over the lines the learner has
 * spoken, of their best speaking score on each line; null before the first try.
 */
public record DialogueResponse(
        String lessonKey, String lessonTitle, PassageResponse passage, Integer bestScore) {}
