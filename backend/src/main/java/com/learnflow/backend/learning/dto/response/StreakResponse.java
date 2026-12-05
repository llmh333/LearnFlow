package com.learnflow.backend.learning.dto.response;

/** Days studied in a row (D30); {@code freezeUsedThisWeek}: a missed day this week was bridged. */
public record StreakResponse(int current, boolean studiedToday, boolean freezeUsedThisWeek) {}
