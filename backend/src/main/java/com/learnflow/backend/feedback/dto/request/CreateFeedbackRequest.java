package com.learnflow.backend.feedback.dto.request;

import com.learnflow.backend.feedback.domain.FeedbackCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** {@code page} is the path the learner was on, if the client knows it. */
public record CreateFeedbackRequest(
        @NotNull FeedbackCategory category,
        @NotBlank @Size(max = 2000) String message,
        @Size(max = 200) String page) {}
