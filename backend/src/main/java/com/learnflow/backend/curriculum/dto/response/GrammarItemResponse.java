package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.GrammarPoint;
import java.util.List;

/** A grammar point with its example sentences, as taught in a lesson. */
public record GrammarItemResponse(
        Long id,
        String key,
        String pattern,
        String meaningVi,
        String explanationVi,
        String level,
        List<SentenceItemResponse> examples) {

    public static GrammarItemResponse from(GrammarPoint g) {
        return new GrammarItemResponse(
                g.getId(),
                g.getContentKey(),
                g.getPattern(),
                g.getMeaningVi(),
                g.getExplanationVi(),
                g.getLevel() == null ? null : g.getLevel().getCode(),
                g.getExamples().stream().map(SentenceItemResponse::from).toList());
    }
}
