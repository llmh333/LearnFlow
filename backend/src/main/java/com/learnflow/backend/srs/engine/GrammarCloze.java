package com.learnflow.backend.srs.engine;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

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

    /**
     * A placeholder in a pattern of a language written in latin letters (D75): capitalised (S, N,
     * V-ing, Adj), except the pronoun I; lower-case words are the fixed parts.
     */
    private static final Pattern SPACED_PLACEHOLDER =
            Pattern.compile("(?!I$)[A-Z][A-Za-z-]*[0-9]*");

    private GrammarCloze() {}

    /** The sentence split around the hidden part, and the options (answer included, shuffled). */
    public record Cloze(String before, String answer, String after, List<String> options) {}

    /**
     * A written cloze (D122): {@code 本[を|が|に]読む} hides を among the three. Null when it is not one
     * hidden part with three different options or more. The options keep their order.
     */
    public static Cloze parse(String written) {
        int open = written.indexOf('[');
        int close = written.indexOf(']');
        if (open < 0 || close < open) {
            return null;
        }
        List<String> options = List.of(written.substring(open + 1, close).split("\\|"));
        return options.size() < 3
                        || Set.copyOf(options).size() != options.size()
                        || options.stream().anyMatch(String::isBlank)
                ? null
                : new Cloze(
                        written.substring(0, open),
                        options.getFirst(),
                        written.substring(close + 1),
                        options);
    }

    /** The written cloze of this sentence, its options shuffled; null when it has none. */
    public static Cloze written(List<String> clozes, String text, Random random) {
        return clozes.stream()
                .map(GrammarCloze::parse)
                .filter(Objects::nonNull)
                .filter(c -> (c.before() + c.answer() + c.after()).equals(text))
                .findFirst()
                .map(c ->
                        new Cloze(c.before(), c.answer(), c.after(), shuffled(c.options(), random)))
                .orElse(null);
    }

    /**
     * The fixed parts of a pattern, grouped by alternatives, in pattern order. {@code ・} separates
     * whole alternative patterns, {@code ／} alternatives of one part, {@code ～} stands for "the
     * sentence before".
     */
    public static List<List<String>> fixedParts(String pattern) {
        return fixedParts(pattern, false);
    }

    /**
     * As {@link #fixedParts(String)}; with {@code wholeWords} only capitalised words are
     * placeholders, and parts without a letter ({@code +}) are skipped.
     */
    public static List<List<String>> fixedParts(String pattern, boolean wholeWords) {
        Pattern placeholder = wholeWords ? SPACED_PLACEHOLDER : PLACEHOLDER;
        List<List<String>> groups = new ArrayList<>();
        for (String variant : pattern.split("・")) {
            for (String token : variant.replace("～", " ").trim().split("\\s+")) {
                List<String> group = new ArrayList<>();
                for (String alternative : token.split("／")) {
                    String part = alternative.strip();
                    if (!part.isEmpty()
                            && !placeholder.matcher(part).matches()
                            && part.codePoints().anyMatch(Character::isLetter)) {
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
        return of(pattern, text, classes, exclusions, false, variant, random);
    }

    /**
     * As {@link #of(String, String, List, Map, long, Random)}; with {@code wholeWords} (languages
     * with spaces, D75) a part only counts where it stands as whole words, in any letter case
     * ({@code a} is not found in {@code cat}, {@code the} is found in {@code The}), and the options
     * take the hidden word's capital when it starts with one.
     */
    public static Cloze of(
            String pattern,
            String text,
            List<List<String>> classes,
            Map<String, Set<String>> exclusions,
            boolean wholeWords,
            long variant,
            Random random) {
        List<List<String>> groups = fixedParts(pattern, wholeWords);
        List<String> all = groups.stream().flatMap(List::stream).toList();
        List<String> candidates = new ArrayList<>();
        for (String part : all) {
            // そこ is not hidden inside あそこ, nor で inside です: no longer part may hold it.
            boolean insideLonger =
                    Stream.concat(all.stream(), classes.stream().flatMap(List::stream))
                            .anyMatch(o ->
                                    o.length() > part.length()
                                            && overlaps(o, part, wholeWords)
                                            && occurrences(text, o, wholeWords) > 0);
            // Without a rival of its own kind (name, yesterday) the wrong options would be words
            // that never fit there: nothing to think about, so nothing to ask (D114).
            boolean hasRivals =
                    Stream.concat(groups.stream(), classes.stream())
                            .anyMatch(g -> g.size() > 1 && g.contains(part));
            if (occurrences(text, part, wholeWords) == 1
                    && hasRivals
                    && !insideLonger
                    && !candidates.contains(part)) {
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
                if (!excluded.contains(option) && !overlaps(option, answer, wholeWords)) {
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
        int at = indexOf(text, answer, 0, wholeWords);
        String shown = text.substring(at, at + answer.length());
        if (wholeWords && !shown.equals(answer) && Character.isUpperCase(shown.charAt(0))) {
            choices = choices.stream().map(GrammarCloze::capitalized).toList();
        }
        return new Cloze(
                text.substring(0, at), shown, text.substring(at + answer.length()), choices);
    }

    /**
     * Hides {@code verb}, a word of the sentence, among forms of the same verb (visit, visits,
     * visited, visiting); null when the word is not in the sentence exactly once.
     */
    public static Cloze ofVerb(String text, String verb, List<String> forms, Random random) {
        if (occurrences(text, verb, true) != 1) {
            return null;
        }
        List<String> options = new ArrayList<>(forms);
        options.add(verb);
        int at = indexOf(text, verb, 0, true);
        return new Cloze(
                text.substring(0, at),
                verb,
                text.substring(at + verb.length()),
                shuffled(options, random));
    }

    /** Whether one part holds the other: as substrings, or as whole words in word mode. */
    private static boolean overlaps(String a, String b, boolean wholeWords) {
        if (!wholeWords) {
            return a.contains(b) || b.contains(a);
        }
        return indexOf(a, b, 0, true) >= 0 || indexOf(b, a, 0, true) >= 0;
    }

    private static String capitalized(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /** The next place {@code part} occurs from {@code from}, or -1. */
    private static int indexOf(String text, String part, int from, boolean wholeWords) {
        if (!wholeWords) {
            return text.indexOf(part, from);
        }
        String lower = text.toLowerCase(Locale.ROOT);
        String p = part.toLowerCase(Locale.ROOT);
        for (int i = lower.indexOf(p, from); i >= 0; i = lower.indexOf(p, i + 1)) {
            boolean startsWord = i == 0 || !Character.isLetter(text.charAt(i - 1));
            int end = i + p.length();
            boolean endsWord = end == text.length() || !Character.isLetter(text.charAt(end));
            if (startsWord && endsWord) {
                return i;
            }
        }
        return -1;
    }

    private static List<String> shuffled(List<String> list, Random random) {
        List<String> copy = new ArrayList<>(new LinkedHashSet<>(list));
        Collections.shuffle(copy, random);
        return copy;
    }

    private static int occurrences(String text, String part, boolean wholeWords) {
        int count = 0;
        for (int i = indexOf(text, part, 0, wholeWords);
                i >= 0;
                i = indexOf(text, part, i + 1, wholeWords)) {
            count++;
        }
        return count;
    }
}
