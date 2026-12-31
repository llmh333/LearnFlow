package com.learnflow.backend.exam.dto.response;

import com.learnflow.backend.exam.domain.ExamAttempt;
import com.learnflow.backend.exam.engine.ExamPaper;
import com.learnflow.backend.exam.engine.ExamPaper.Score;
import java.time.Instant;
import java.util.List;

/**
 * @param languageScore estimated, 0–120
 * @param listeningScore estimated, 0–60; null when that part was left out
 * @param passed null when that part was left out
 */
public record ExamAttemptResponse(
        Long id,
        List<Integer> answers,
        int languageScore,
        Integer listeningScore,
        Boolean passed,
        int durationSeconds,
        Instant finishedAt) {

    public static ExamAttemptResponse from(ExamAttempt a, ExamPaper paper) {
        return new ExamAttemptResponse(
                a.getId(),
                a.getAnswers(),
                a.getLanguageScore(),
                a.getListeningScore(),
                paper.passed(new Score(a.getLanguageScore(), a.getListeningScore())),
                a.getDurationSeconds(),
                a.getFinishedAt());
    }
}
