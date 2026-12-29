package com.learnflow.backend.curriculum.dto.response;

import java.util.List;

/**
 * The task closing a unit (D115). {@code listen}: sentences to hear before answering, empty for
 * most; {@code model}: one way to say it, shown afterwards.
 */
public record UnitTaskResponse(
        String unitKey,
        String title,
        List<String> steps,
        List<SentenceItemResponse> listen,
        List<SentenceItemResponse> model) {}
