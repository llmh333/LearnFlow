package com.learnflow.backend.practice.engine;

import com.learnflow.backend.learning.engine.SkillScorer.Total;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

/**
 * Picks the sentences of a practice session (D52): never practised in that skill first (in the
 * order given, i.e. course order), then the lowest average score, then the fewest attempts. Pure.
 */
public final class PracticePicker {

    public static final int SESSION_SIZE = 5;

    private PracticePicker() {}

    /**
     * @param sentenceIds candidates in course order; duplicates count once
     * @param totals scored attempts of the skill per sentence; absent = never practised
     */
    public static List<Long> pick(List<Long> sentenceIds, Map<Long, Total> totals, int size) {
        List<Long> unique = List.copyOf(new LinkedHashSet<>(sentenceIds));
        Comparator<Long> order =
                Comparator.<Long>comparingInt(id -> totals.containsKey(id) ? 1 : 0)
                        .thenComparingDouble(id -> average(totals.get(id)))
                        .thenComparingLong(
                                id -> totals.containsKey(id) ? totals.get(id).count() : 0)
                        .thenComparingInt(unique::indexOf);
        return unique.stream().sorted(order).limit(size).toList();
    }

    private static double average(Total t) {
        return t == null || t.count() == 0 ? 0 : t.sum() / t.count();
    }
}
