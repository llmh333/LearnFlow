package com.learnflow.backend.exam.dto.response;

import com.learnflow.backend.exam.engine.ExamPaper;
import java.util.List;

/**
 * The paper with its answers (the page keeps them until the end, like a unit test) and the
 * learner's attempts, newest first.
 */
public record ExamResponse(ExamPaper paper, List<ExamAttemptResponse> attempts) {}
