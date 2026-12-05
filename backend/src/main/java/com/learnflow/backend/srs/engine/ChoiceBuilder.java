package com.learnflow.backend.srs.engine;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Builds the options of a multiple-choice question: the answer plus distinct distractors. */
public final class ChoiceBuilder {

    public static final int OPTION_COUNT = 4;

    private ChoiceBuilder() {}

    /**
     * @param pool candidate values; may contain the answer and duplicates, which are skipped
     * @param random seeded by the caller so the same card shows the same options within a day
     * @return the answer and up to {@code OPTION_COUNT - 1} distractors, shuffled
     */
    public static List<String> options(String answer, List<String> pool, Random random) {
        List<String> candidates = new ArrayList<>(new LinkedHashSet<>(pool));
        candidates.remove(answer);
        Collections.shuffle(candidates, random);
        Set<String> options = new LinkedHashSet<>();
        options.add(answer);
        for (String candidate : candidates) {
            if (options.size() == OPTION_COUNT) {
                break;
            }
            options.add(candidate);
        }
        List<String> shuffled = new ArrayList<>(options);
        Collections.shuffle(shuffled, random);
        return shuffled;
    }
}
