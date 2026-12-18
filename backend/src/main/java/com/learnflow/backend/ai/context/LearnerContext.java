package com.learnflow.backend.ai.context;

import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import java.util.ArrayList;
import java.util.List;

/**
 * The limited slice of the learner's data an AI prompt actually needs (D65): level, current unit,
 * recently learned words and grammar, open mistakes. Never the whole database.
 */
public record LearnerContext(
        String languageCode,
        String currentLevel,
        String unitTitle,
        List<WordItemResponse> knownWords,
        List<GrammarItemResponse> knownGrammar,
        List<MistakeResponse> openMistakes) {

    /** Upper bound of {@link #render()}, so the context never crowds out the prompt itself. */
    public static final int MAX_CHARS = 2000;

    /** Only the level, nothing learned yet. */
    public static LearnerContext basic(String languageCode, String currentLevel) {
        return new LearnerContext(
                languageCode, currentLevel, null, List.of(), List.of(), List.of());
    }

    /**
     * Plain-text block for a system prompt, at most {@value #MAX_CHARS} characters. Cut in priority
     * order: level, unit, words, grammar, mistakes; the first line that does not fit ends it.
     */
    public String render() {
        List<List<String>> sections = new ArrayList<>();
        sections.add(List.of("Learner level: " + currentLevel));
        if (unitTitle != null) {
            sections.add(List.of("Current unit: " + unitTitle));
        }
        sections.add(
                section(
                        "Words the learner has learned (written / reading: Vietnamese meaning):",
                        knownWords.stream().map(LearnerContext::word).toList()));
        sections.add(
                section(
                        "Grammar the learner has learned (key: pattern):",
                        knownGrammar.stream()
                                .map(g -> "- " + g.key() + ": " + g.pattern())
                                .toList()));
        sections.add(
                section(
                        "The learner's recent mistakes (sentence, skill):",
                        openMistakes.stream().map(LearnerContext::mistake).toList()));

        StringBuilder text = new StringBuilder();
        for (List<String> lines : sections) {
            for (String line : lines) {
                if (text.length() + line.length() + 1 > MAX_CHARS) {
                    return text.toString().stripTrailing();
                }
                text.append(line).append('\n');
            }
        }
        return text.toString().stripTrailing();
    }

    /** A header and its items; nothing when there are no items. The header sticks to item one. */
    private static List<String> section(String header, List<String> items) {
        if (items.isEmpty()) {
            return List.of();
        }
        List<String> lines = new ArrayList<>();
        lines.add(header + "\n" + items.getFirst());
        lines.addAll(items.subList(1, items.size()));
        return lines;
    }

    private static String word(WordItemResponse w) {
        String form = w.written() == null ? w.reading() : w.written() + " / " + w.reading();
        return "- " + form + ": " + String.join(", ", w.meaningsVi());
    }

    private static String mistake(MistakeResponse m) {
        String what =
                m.sentence() != null
                        ? m.sentence().text()
                        : m.kana() != null ? m.kana().character() : m.original();
        return "- " + what + (m.skill() == null ? "" : " (" + m.skill() + ")");
    }
}
