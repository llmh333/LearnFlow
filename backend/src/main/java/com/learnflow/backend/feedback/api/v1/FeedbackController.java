package com.learnflow.backend.feedback.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.feedback.FeedbackService;
import com.learnflow.backend.feedback.dto.request.CreateFeedbackRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Feedback.BASE)
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void create(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody CreateFeedbackRequest request) {
        feedbackService.create(userId, request);
    }
}
