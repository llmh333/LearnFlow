package com.learnflow.backend.practice.dto.response;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.UnitOptionResponse;
import java.util.List;

/** The practice page (D53): one card per skill, the units to choose from, how many dialogues. */
public record PracticeOverviewResponse(
        /** Speaking, listening, reading, writing. */
        List<SkillCardResponse> skills,
        /** Units with done lessons, for the {@code UNIT} source. */
        List<UnitOptionResponse> units,
        /** Dialogues of done lessons that can be role-played (D57). */
        int dialogues) {

    /**
     * {@code score} 0–100 over 30 days, null when not practised. {@code open} is false while there
     * is nothing to practise in that skill (D56). {@code mistakes} counts what was last scored
     * below 50 in 30 days; {@code suggested} marks the weakest open skill.
     */
    public record SkillCardResponse(
            Skill skill,
            Integer score,
            long count,
            boolean open,
            int mistakes,
            boolean suggested) {}
}
