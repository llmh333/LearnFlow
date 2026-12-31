package com.learnflow.backend.exam.dto.response;

/**
 * @param locked part of the Pro plan for this learner
 * @param last the learner's latest attempt, or null
 */
public record ExamSummaryResponse(
        String key,
        String title,
        int minutes,
        int questions,
        boolean locked,
        ExamAttemptResponse last) {}
