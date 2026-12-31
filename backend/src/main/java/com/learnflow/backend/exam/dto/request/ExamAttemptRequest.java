package com.learnflow.backend.exam.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;

/**
 * A finished exam.
 *
 * @param answers option numbers from 1 in question order, 0 for a question left blank
 * @param listening false when the learner left the listening part out
 */
public record ExamAttemptRequest(
        @NotNull List<@NotNull Integer> answers,
        @NotNull Boolean listening,
        @NotNull @Min(0) Integer durationSeconds) {}
