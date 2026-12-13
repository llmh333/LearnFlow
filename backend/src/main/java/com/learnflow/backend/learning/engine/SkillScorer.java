package com.learnflow.backend.learning.engine;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.srs.domain.QuestionType;
import java.util.EnumMap;
import java.util.Map;

/**
 * Skill scores (D49): skill exercises count with their score, reviews count 100 when answered
 * correctly (not AGAIN) and 0 otherwise, under the skill their question type trains. Pure.
 */
public final class SkillScorer {

    private SkillScorer() {}

    /** Sum of scores (0–100 each) and how many there were. */
    public record Total(double sum, long count) {

        public static final Total EMPTY = new Total(0, 0);

        Total plus(Total other) {
            return new Total(sum + other.sum, count + other.count);
        }
    }

    /** A skill's average over a period; {@code score} is null when nothing was scored. */
    public record Score(Skill skill, Integer score, long count) {}

    /** The skill a review question trains: hearing, producing kana, or reading. */
    public static Skill skillOf(QuestionType type) {
        return switch (type) {
            case AUDIO_TO_KANA, AUDIO_TO_MEANING -> Skill.LISTENING;
            case MEANING_TO_KANA, WRITE_KANA -> Skill.WRITING;
            case KANA_TO_ROMAJI,
                    WORD_TO_MEANING,
                    WORD_TO_READING,
                    KANJI_TO_MEANING,
                    KANJI_TO_READING ->
                    Skill.READING;
        };
    }

    /** Review answers as totals per skill: {@code correct × 100} over {@code answers}. */
    public static Total reviews(long answers, long correct) {
        return new Total(correct * 100.0, answers);
    }

    /** Every skill in {@link Skill} order, combining exercise and review totals. */
    public static Map<Skill, Score> scores(
            Map<Skill, Total> exercises, Map<QuestionType, Total> reviews) {
        Map<Skill, Total> totals = new EnumMap<>(Skill.class);
        exercises.forEach((skill, t) -> totals.merge(skill, t, Total::plus));
        reviews.forEach((type, t) -> totals.merge(skillOf(type), t, Total::plus));
        Map<Skill, Score> scores = new EnumMap<>(Skill.class);
        for (Skill skill : Skill.values()) {
            Total t = totals.getOrDefault(skill, Total.EMPTY);
            scores.put(
                    skill,
                    new Score(
                            skill,
                            t.count() == 0 ? null : (int) Math.round(t.sum() / t.count()),
                            t.count()));
        }
        return scores;
    }

    /**
     * The skill with the lowest score (D52); one never scored counts as 0, and ties go to the
     * earlier skill in {@link Skill} order (speaking first).
     */
    public static Skill weakest(Map<Skill, Score> scores) {
        Skill weakest = null;
        int lowest = Integer.MAX_VALUE;
        for (Skill skill : Skill.values()) {
            Score s = scores.get(skill);
            int value = s == null || s.score() == null ? 0 : s.score();
            if (value < lowest) {
                lowest = value;
                weakest = skill;
            }
        }
        return weakest;
    }
}
