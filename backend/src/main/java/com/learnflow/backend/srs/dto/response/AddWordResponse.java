package com.learnflow.backend.srs.dto.response;

/** Result of adding a dictionary word to the user's reviews. */
public record AddWordResponse(Long wordId, boolean created) {}
