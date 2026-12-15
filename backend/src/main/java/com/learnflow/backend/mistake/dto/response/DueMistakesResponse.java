package com.learnflow.backend.mistake.dto.response;

import java.util.List;

/** Mistakes due for review today, oldest due first, and how many are due in total (D62). */
public record DueMistakesResponse(long totalDue, List<MistakeResponse> mistakes) {}
