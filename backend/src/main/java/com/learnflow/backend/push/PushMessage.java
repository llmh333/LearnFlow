package com.learnflow.backend.push;

/** What a notification shows; {@code url} is the path it opens. */
public record PushMessage(String title, String body, String url) {}
