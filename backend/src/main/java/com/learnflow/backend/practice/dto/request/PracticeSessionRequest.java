package com.learnflow.backend.practice.dto.request;

import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest.Attempt;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * A finished (or stopped) practice session or role-play (D58): its exercises and how long it took
 * in seconds (optional, measured by the client). A lesson key on an attempt is ignored.
 */
public record PracticeSessionRequest(
        @Min(0) Integer durationSeconds,
        @NotEmpty @Size(max = SkillAttemptsRequest.MAX_ATTEMPTS) List<@Valid Attempt> attempts) {}
