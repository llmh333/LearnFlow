package com.learnflow.backend.srs.engine;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Builds a cloze from a grammar point's example sentence (D63), with no content written for it. The
 * pattern's fixed parts ({@code N1 は N2 です} → {@code は}, {@code です}; alternatives such as {@code
 * これ／それ／あれ} form one group) are candidates; one that occurs exactly once in the sentence is hidden.
 * Wrong options come first from the same group (それ for これ), then from the answer's word class (a
 * particle against particles), then from the classes in order; never one the language excludes for
 * that answer (が for は). The learner also sees the sentence's translation, which tells apart
 * options that would be grammatical too. Pure.
 */
public final class GrammarCloze {

    /** A placeholder of the pattern notation: N, N1, V, A, Adj… */
    private static final Pattern PLACEHOLDER = Pattern.compile("[A-Za-z]+[0-9]*");

    private GrammarCloze() {}

    /** The sentence split around the hidden part, and the options (answer included, shuffled). */
    public record Cloze(String before, String answer, String after, List<String> options) {}

    /**
     * The fixed parts of a pattern, grouped by alternatives, in pattern order. {@code ・} separates
     * whole alternative patterns, {@code ／} alternatives of one part, {@code ～} stands for "the
     * sentence before".
     */
    public static List<List<String>> fixedParts(String pattern) {
        List<List<String>> groups = new ArrayList<>();
        for (String variant : pattern.split("・")) {
            for (String token : variant.replace("～", " ").trim().split("\\s+")) {
                List<String> group = new ArrayList<>();
                for (String alternative : token.split("／")) {
                    String part = alternative.strip();
                    if (!part.isEmpty() && !PLACEHOLDER.matcher(part).matches()) {
                        group.add(part);
                    }
                }
                if (!group.isEmpty() && !groups.contains(group)) {
                    groups.add(group);
                }
            }
        }
        return groups;
    }

    /**
     * A cloze of {@code text}, or null when no fixed part of the pattern occurs exactly once in it.
     *
     * @param classes the language's word classes; wrong options come from the answer's class
     * @param exclusions options never offered against an answer (は → が)
     * @param variant picks among the parts that can be hidden (changes from review to review)
     * @param random seeded by the caller so a card shows the same options within a day
     */
    public static Cloze of(
            String pattern,
            String text,
            List<List<String>> classes,
            Map<String, Set<String>> exclusions,
            long variant,
            Random random) {
        List<List<String>> groups = fixedParts(pattern);
        List<String> all = groups.stream().flatMap(List::stream).toList();
        List<String> candidates = new ArrayList<>();
        for (String part : all) {
            // そこ is not hidden inside あそこ: a longer part holding it must not be in the text.
            boolean insideLonger =
                    all.stream()
                            .anyMatch(o ->
                                    o.length() > part.length()
                                            && o.contains(part)
                                            && text.contains(o));
            if (occurrences(text, part) == 1 && !insideLonger && !candidates.contains(part)) {
                candidates.add(part);
            }
        }
        if (candidates.isEmpty()) {
            return null;
        }
        String answer = candidates.get((int) Math.floorMod(variant, candidates.size()));
        List<String> siblings =
                groups.stream()
                        .filter(g -> g.contains(answer))
                        .flatMap(List::stream)
                        .filter(p -> !p.equals(answer))
                        .toList();
        List<String> sameClass =
                shuffled(
                        classes.stream()
                                .filter(c -> c.contains(answer))
                                .flatMap(List::stream)
                                .toList(),
                        random);
        // A class too small for four options is filled from the classes in order.
        List<String> anyClass =
                classes.stream().flatMap(c -> shuffled(c, random).stream()).toList();
        Set<String> excluded = exclusions.getOrDefault(answer, Set.of());
        Set<String> options = new LinkedHashSet<>();
        options.add(answer);
        options.addAll(siblings);
        for (List<String> pool : List.of(sameClass, anyClass)) {
            for (String option : pool) {
                if (options.size() >= ChoiceBuilder.OPTION_COUNT) {
                    break;
                }
                // An option inside the answer or around it (です / ですか) could read as right too.
                if (!excluded.contains(option)
                        && !option.contains(answer)
                        && !answer.contains(option)) {
                    options.add(option);
                }
            }
        }
        List<String> choices =
                shuffled(
                        new ArrayList<>(options)
                                .subList(0, Math.min(options.size(), ChoiceBuilder.OPTION_COUNT)),
                        random);
        if (!choices.contains(answer)) {
            choices.set(0, answer);
            Collections.shuffle(choices, random);
        }
        int at = text.indexOf(answer);
        return new Cloze(
                text.substring(0, at), answer, text.substring(at + answer.length()), choices);
    }

    private static List<String> shuffled(List<String> list, Random random) {
        List<String> copy = new ArrayList<>(new LinkedHashSet<>(list));
        Collections.shuffle(copy, random);
        return copy;
    }

    private static int occurrences(String text, String part) {
        int count = 0;
        for (int i = text.indexOf(part); i >= 0; i = text.indexOf(part, i + 1)) {
            count++;
        }
        return count;
    }
}
