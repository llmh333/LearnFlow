package com.learnflow.backend.learning.dto.request;

import com.learnflow.backend.learning.domain.Skill;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** The exercises of one finished lesson part or practice session (D49). */
public record SkillAttemptsRequest(
        @NotEmpty @Size(max = SkillAttemptsRequest.MAX_ATTEMPTS) List<@Valid Attempt> attempts) {

    public static final int MAX_ATTEMPTS = 50;

    /**
     * One exercise. {@code lessonKey} and {@code sentenceId} are optional; {@code score} 0–100 is
     * null when the learner skipped it.
     */
    public record Attempt(
            @NotNull Skill skill,
            String lessonKey,
            Long sentenceId,
            @Min(0) @Max(100) Integer score) {}
}
