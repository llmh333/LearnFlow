package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.Passage;
import com.learnflow.backend.curriculum.domain.PassageKind;
import java.util.List;

/**
 * A lesson's dialogue or reading text (D44), lines in order, with its two questions (D115): {@code
 * gist} is the main idea and {@code answers} the options of {@code question}, the right one first;
 * empty when the passage has none.
 */
public record PassageResponse(
        String key,
        PassageKind kind,
        String title,
        List<LineResponse> lines,
        List<String> gist,
        String question,
        List<String> answers) {

    /** One line: who says it (null in a reading text) and the sentence. */
    public record LineResponse(String speaker, SentenceItemResponse sentence) {}

    public static PassageResponse from(Passage p) {
        return new PassageResponse(
                p.getContentKey(),
                p.getKind(),
                p.getTitle(),
                p.getLines().stream()
                        .map(l ->
                                new LineResponse(
                                        l.getSpeaker(), SentenceItemResponse.from(l.getSentence())))
                        .toList(),
                List.copyOf(p.getGist()),
                p.getQuestion(),
                List.copyOf(p.getAnswers()));
    }
}
