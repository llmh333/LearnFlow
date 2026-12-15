package com.learnflow.backend.learning.engine;

import com.learnflow.backend.learning.domain.Skill;
import java.util.Collection;
import java.util.EnumMap;
import java.util.Map;

/**
 * Skill scores (D54): the average score of skill exercises, from lessons and practice. Reviews do
 * not count here; their accuracy is the separate "memory" figure. Pure.
 */
public final class SkillScorer {

    private SkillScorer() {}

    /** Sum of scores (0–100 each) and how many there were. */
    public record Total(double sum, long count) {

        public static final Total EMPTY = new Total(0, 0);
    }

    /** A skill's average over a period; {@code score} is null when nothing was scored. */
    public record Score(Skill skill, Integer score, long count) {}

    /** Every skill in {@link Skill} order. */
    public static Map<Skill, Score> scores(Map<Skill, Total> exercises) {
        Map<Skill, Score> scores = new EnumMap<>(Skill.class);
        for (Skill skill : Skill.values()) {
            Total t = exercises.getOrDefault(skill, Total.EMPTY);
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
     * The skill to practise next among the {@code open} ones (D54): a skill never scored comes
     * before any scored one, then the lowest score; ties go to the earlier skill in {@link Skill}
     * order (speaking first). Null when no skill is open.
     */
    public static Skill weakest(Map<Skill, Score> scores, Collection<Skill> open) {
        Skill weakest = null;
        int lowest = Integer.MAX_VALUE;
        for (Skill skill : Skill.values()) {
            if (!open.contains(skill)) {
                continue;
            }
            Score s = scores.get(skill);
            int value = s == null || s.score() == null ? -1 : s.score();
            if (value < lowest) {
                lowest = value;
                weakest = skill;
            }
        }
        return weakest;
    }
}
