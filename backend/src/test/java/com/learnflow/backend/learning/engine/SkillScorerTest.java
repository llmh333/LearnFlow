package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.engine.SkillScorer.Score;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class SkillScorerTest {

    private static final Set<Skill> ALL = EnumSet.allOf(Skill.class);

    @Test
    void scores_averageExercisesPerSkill_inSkillOrder() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(
                                Skill.READING, new Total(250, 3),
                                Skill.SPEAKING, new Total(90, 1)));

        assertThat(scores.values())
                .containsExactly(
                        new Score(Skill.SPEAKING, 90, 1),
                        new Score(Skill.LISTENING, null, 0),
                        new Score(Skill.READING, 83, 3),
                        new Score(Skill.WRITING, null, 0));
    }

    @Test
    void weakest_isTheLowestScore() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(
                                Skill.SPEAKING, new Total(90, 1),
                                Skill.LISTENING, new Total(70, 1),
                                Skill.READING, new Total(40, 1),
                                Skill.WRITING, new Total(60, 1)));

        assertThat(SkillScorer.weakest(scores, ALL)).isEqualTo(Skill.READING);
    }

    @Test
    void weakest_aSkillNeverScored_comesBeforeAZero() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(
                                Skill.SPEAKING, new Total(0, 2),
                                Skill.LISTENING, new Total(90, 1),
                                Skill.WRITING, new Total(90, 1)));

        assertThat(SkillScorer.weakest(scores, ALL)).isEqualTo(Skill.READING);
    }

    @Test
    void weakest_tiesGoToTheEarlierSkill_speakingFirst() {
        assertThat(SkillScorer.weakest(SkillScorer.scores(Map.of()), ALL))
                .isEqualTo(Skill.SPEAKING);
        Map<Skill, Score> tied =
                SkillScorer.scores(
                        Map.of(
                                Skill.SPEAKING, new Total(80, 1),
                                Skill.LISTENING, new Total(50, 1),
                                Skill.READING, new Total(50, 1),
                                Skill.WRITING, new Total(50, 1)));
        assertThat(SkillScorer.weakest(tied, ALL)).isEqualTo(Skill.LISTENING);
    }

    @Test
    void weakest_onlyAmongOpenSkills() {
        Set<Skill> kanaOnly = EnumSet.of(Skill.LISTENING, Skill.READING, Skill.WRITING);
        Map<Skill, Score> scores = SkillScorer.scores(Map.of(Skill.LISTENING, new Total(30, 1)));

        // Speaking is never scored but closed; reading and writing are never scored, reading first.
        assertThat(SkillScorer.weakest(scores, kanaOnly)).isEqualTo(Skill.READING);
        assertThat(SkillScorer.weakest(scores, Set.of())).isNull();
    }
}
