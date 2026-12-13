package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.srs.domain.QuestionType;

/** Reviews answered with one question type, and how many were not rated AGAIN. */
public record AnswerCountResponse(QuestionType questionType, long answers, long correct) {}
