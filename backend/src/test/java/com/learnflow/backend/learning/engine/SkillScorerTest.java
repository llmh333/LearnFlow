package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.engine.SkillScorer.Score;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import com.learnflow.backend.srs.domain.QuestionType;
import java.util.Map;
import org.junit.jupiter.api.Test;

class SkillScorerTest {

    @Test
    void everyQuestionType_trainsASkill() {
        assertThat(SkillScorer.skillOf(QuestionType.AUDIO_TO_KANA)).isEqualTo(Skill.LISTENING);
        assertThat(SkillScorer.skillOf(QuestionType.AUDIO_TO_MEANING)).isEqualTo(Skill.LISTENING);
        assertThat(SkillScorer.skillOf(QuestionType.MEANING_TO_KANA)).isEqualTo(Skill.WRITING);
        assertThat(SkillScorer.skillOf(QuestionType.WRITE_KANA)).isEqualTo(Skill.WRITING);
        for (QuestionType type :
                new QuestionType[] {
                    QuestionType.KANA_TO_ROMAJI,
                    QuestionType.WORD_TO_MEANING,
                    QuestionType.WORD_TO_READING,
                    QuestionType.KANJI_TO_MEANING,
                    QuestionType.KANJI_TO_READING
                }) {
            assertThat(SkillScorer.skillOf(type)).isEqualTo(Skill.READING);
        }
    }

    @Test
    void scores_combineExercisesAndReviews() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(Skill.LISTENING, new Total(160, 2)),
                        Map.of(
                                QuestionType.AUDIO_TO_MEANING, SkillScorer.reviews(2, 1),
                                QuestionType.WORD_TO_MEANING, SkillScorer.reviews(4, 3)));

        // listening: (80 + 80 + 100 + 0) / 4
        assertThat(scores.get(Skill.LISTENING)).isEqualTo(new Score(Skill.LISTENING, 65, 4));
        assertThat(scores.get(Skill.READING)).isEqualTo(new Score(Skill.READING, 75, 4));
        assertThat(scores.get(Skill.SPEAKING)).isEqualTo(new Score(Skill.SPEAKING, null, 0));
        assertThat(scores.keySet())
                .containsExactly(Skill.SPEAKING, Skill.LISTENING, Skill.READING, Skill.WRITING);
    }

    @Test
    void weakest_isTheLowestScore() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(
                                Skill.SPEAKING, new Total(90, 1),
                                Skill.LISTENING, new Total(70, 1),
                                Skill.READING, new Total(40, 1),
                                Skill.WRITING, new Total(60, 1)),
                        Map.of());
        assertThat(SkillScorer.weakest(scores)).isEqualTo(Skill.READING);
    }

    @Test
    void weakest_countsANeverScoredSkillAsZero() {
        Map<Skill, Score> scores =
                SkillScorer.scores(
                        Map.of(Skill.SPEAKING, new Total(10, 1), Skill.READING, new Total(5, 1)),
                        Map.of());
        assertThat(SkillScorer.weakest(scores)).isEqualTo(Skill.LISTENING);
    }

    @Test
    void weakest_breaksTiesSpeakingFirst() {
        assertThat(SkillScorer.weakest(SkillScorer.scores(Map.of(), Map.of())))
                .isEqualTo(Skill.SPEAKING);
        Map<Skill, Score> tied =
                SkillScorer.scores(
                        Map.of(
                                Skill.SPEAKING, new Total(80, 1),
                                Skill.LISTENING, new Total(50, 1),
                                Skill.READING, new Total(90, 1),
                                Skill.WRITING, new Total(50, 1)),
                        Map.of());
        assertThat(SkillScorer.weakest(tied)).isEqualTo(Skill.LISTENING);
    }
}
