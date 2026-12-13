package com.learnflow.backend.curriculum.dto.response;

/**
 * The word under a tapped character (D46): {@code text.substring(start, end)} in UTF-16 indexes, or
 * just the tapped character with {@code word} null when no dictionary word covers it.
 */
public record LookupResponse(int start, int end, WordSummaryResponse word) {}
