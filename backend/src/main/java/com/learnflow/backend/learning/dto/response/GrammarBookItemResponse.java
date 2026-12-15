package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.learning.domain.Mastery;

/**
 * One grammar point of the grammar book (D64), in course order: where it is first taught, how well
 * it is known ({@code NOT_STARTED} before its lesson is done) and how many open mistakes are about
 * it.
 */
public record GrammarBookItemResponse(
        String key,
        String pattern,
        String meaningVi,
        String level,
        String courseTitle,
        String unitKey,
        String unitTitle,
        Mastery mastery,
        int openMistakes) {}
