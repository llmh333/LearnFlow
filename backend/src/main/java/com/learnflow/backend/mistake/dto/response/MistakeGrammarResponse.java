package com.learnflow.backend.mistake.dto.response;

/** The grammar point a mistake is about, enough to name it and link to it. */
public record MistakeGrammarResponse(String key, String pattern, String meaningVi) {}
