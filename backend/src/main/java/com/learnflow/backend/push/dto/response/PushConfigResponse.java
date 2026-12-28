package com.learnflow.backend.push.dto.response;

/** {@code publicKey} (VAPID, base64url) is null when the server has no keys: push is off. */
public record PushConfigResponse(String publicKey) {}
