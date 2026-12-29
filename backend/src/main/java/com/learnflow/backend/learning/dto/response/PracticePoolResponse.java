package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/**
 * What the user's done lessons teach that practice can use (D55–D57), in course order. A sentence
 * or kana taught by several lessons appears once, under the first unit that teaches it.
 */
public record PracticePoolResponse(
        /** Units with at least one done lesson that has sentences or kana. */
        List<UnitOptionResponse> units,
        List<PoolSentenceResponse> sentences,
        List<PoolKanaResponse> kana,
        /** Dialogues ({@link PassageKind#DIALOGUE}) of done lessons. */
        List<PoolDialogueResponse> dialogues) {

    public record UnitOptionResponse(String key, String title, String courseTitle) {}

    public record PoolSentenceResponse(String unitKey, SentenceItemResponse sentence) {}

    public record PoolKanaResponse(String unitKey, KanaResponse kana) {}

    public record PoolDialogueResponse(
            String lessonKey, String lessonTitle, PassageResponse passage) {}

    /**
     * Skills with something to practise (D56): speaking needs sentences (single words are not
     * recognised reliably); listening, reading and writing need sentences or kana.
     */
    public Set<Skill> openSkills() {
        if (sentences.stream().anyMatch(s -> !s.sentence().isWord())) {
            return EnumSet.allOf(Skill.class);
        }
        if (!kana.isEmpty()) {
            return EnumSet.of(Skill.LISTENING, Skill.READING, Skill.WRITING);
        }
        return EnumSet.noneOf(Skill.class);
    }
}
