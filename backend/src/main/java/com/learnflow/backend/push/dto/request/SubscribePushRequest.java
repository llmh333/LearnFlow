package com.learnflow.backend.push.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** What {@code PushManager.subscribe()} returns in the browser; both keys are base64url. */
public record SubscribePushRequest(
        @NotBlank @Size(max = 1000) String endpoint,
        @NotBlank @Size(max = 100) String p256dh,
        @NotBlank @Size(max = 40) String auth) {}
