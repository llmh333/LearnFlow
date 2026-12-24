package com.learnflow.backend.curriculum.engine;

import com.learnflow.backend.curriculum.domain.ReadingKind;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * English (R8): CEFR levels, the US IPA transcription as a word's reading (D71), words separated by
 * spaces (D74) and the regular inflections a word is looked up by.
 */
public final class EnglishRules implements LanguageRules {

    /** Lower-case latin letters, IPA symbols, stress and length marks, syllable dots, spaces. */
    private static final Pattern IPA =
            Pattern.compile("[a-zæðŋθɐ-ʯˈˌːˑ.\\u0300-\\u036F ]+"); // ɐ-ʯ: the IPA Extensions block

    private static final Set<Character> VOWELS = Set.of('a', 'e', 'i', 'o', 'u');

    @Override
    public String code() {
        return "en";
    }

    @Override
    public List<String> levels() {
        return List.of("A1", "A2", "B1", "B2", "C1", "C2");
    }

    @Override
    public boolean isValidReading(String reading) {
        return reading != null
                && !reading.isBlank()
                && reading.strip().equals(reading)
                && IPA.matcher(reading).matches();
    }

    @Override
    public String readingRule() {
        return "a US IPA transcription without slashes, e.g. ˈwɔtɚ";
    }

    @Override
    public Set<ReadingKind> characterReadingKinds() {
        return Set.of();
    }

    @Override
    public List<String> checkFurigana(String furigana, String text, String reading) {
        return List.of("furigana is only for Japanese");
    }

    @Override
    public boolean usesKana() {
        return false;
    }

    @Override
    public boolean separatesWords() {
        return true;
    }

    @Override
    public WordQuestions wordQuestions() {
        return WordQuestions.SPELLING;
    }

    /**
     * Plural for nouns; third person, past and -ing for verbs; -er/-est for one-syllable
     * adjectives. Irregular forms (went, children) are written in the content's {@code forms}
     * instead, and a spelling this produces for an irregular word (goed) matches nothing in real
     * text.
     */
    @Override
    public List<String> inflections(String written, List<String> partOfSpeech) {
        if (written == null || written.isBlank() || written.contains(" ")) {
            return List.of();
        }
        String w = written.toLowerCase(Locale.ROOT);
        List<String> pos = partOfSpeech == null ? List.of() : partOfSpeech;
        Set<String> forms = new LinkedHashSet<>();
        if (pos.contains("noun")) {
            forms.add(plural(w));
        }
        if (pos.contains("verb")) {
            forms.add(thirdPerson(w));
            forms.add(past(w));
            forms.add(ing(w));
        }
        if (pos.contains("adjective") && syllables(w) == 1) {
            String stem = w.endsWith("e") ? w.substring(0, w.length() - 1) : doubled(w);
            forms.add(stem + "er");
            forms.add(stem + "est");
        }
        forms.remove(w);
        return new ArrayList<>(forms);
    }

    /**
     * Articles, prepositions, be, auxiliaries, pronouns and wh-words (D75); a hidden word is
     * offered only words of its own class.
     */
    @Override
    public List<List<String>> grammarClozeClasses() {
        return List.of(
                List.of("a", "an", "the"),
                List.of("in", "on", "at", "to", "from", "with", "for", "of", "by"),
                List.of("am", "is", "are", "was", "were"),
                List.of("do", "does", "did", "can", "could", "may", "will", "have", "has"),
                List.of("if", "when", "while", "because", "so", "although"),
                List.of(
                        "I", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us",
                        "them"),
                List.of("what", "where", "when", "who", "why", "how", "which"));
    }

    /**
     * Pairs a Vietnamese translation cannot tell apart: Vietnamese marks neither definiteness
     * (a/the) nor tense (is/was, do/did), so neither is offered against the other. Options that
     * also make a correct sentence are left out too: "Where are you at?", "I'm in Vietnam", "Who /
     * Where is this?" (A1 content review).
     */
    @Override
    public Map<String, Set<String>> grammarClozeExclusions() {
        return Map.ofEntries(
                Map.entry("a", Set.of("the")),
                Map.entry("an", Set.of("the")),
                Map.entry("the", Set.of("a", "an")),
                Map.entry("am", Set.of("was")),
                Map.entry("is", Set.of("was")),
                Map.entry("are", Set.of("were")),
                Map.entry("was", Set.of("am", "is")),
                Map.entry("were", Set.of("are")),
                Map.entry("do", Set.of("did", "will", "may")),
                Map.entry("does", Set.of("did", "will", "may")),
                Map.entry("did", Set.of("do", "does")),
                Map.entry("will", Set.of("do", "does", "can", "may", "did", "have")),
                Map.entry("have", Set.of("did", "do", "can", "may")),
                Map.entry("has", Set.of("did", "does", "can", "may")),
                Map.entry("can", Set.of("will", "could", "may")),
                Map.entry("could", Set.of("can", "may")),
                Map.entry("may", Set.of("can", "could")),
                Map.entry("when", Set.of("while", "if")),
                Map.entry("while", Set.of("when")),
                Map.entry("if", Set.of("when")),
                Map.entry("from", Set.of("at", "in")),
                Map.entry("what", Set.of("who", "where")));
    }

    static String plural(String w) {
        if (w.endsWith("s")
                || w.endsWith("x")
                || w.endsWith("z")
                || w.endsWith("ch")
                || w.endsWith("sh")) {
            return w + "es";
        }
        if (endsWithConsonantY(w)) {
            return w.substring(0, w.length() - 1) + "ies";
        }
        return w + "s";
    }

    static String thirdPerson(String w) {
        boolean consonantO =
                w.length() > 1 && w.endsWith("o") && !isVowel(w.charAt(w.length() - 2));
        return consonantO ? w + "es" : plural(w);
    }

    static String past(String w) {
        if (w.endsWith("e")) {
            return w + "d";
        }
        if (endsWithConsonantY(w)) {
            return w.substring(0, w.length() - 1) + "ied";
        }
        return doubled(w) + "ed";
    }

    static String ing(String w) {
        if (w.endsWith("ie")) {
            return w.substring(0, w.length() - 2) + "ying";
        }
        if (w.endsWith("e") && !w.endsWith("ee") && w.length() > 2) {
            return w.substring(0, w.length() - 1) + "ing";
        }
        return doubled(w) + "ing";
    }

    /**
     * Doubles the final consonant of a one-syllable consonant-vowel-consonant word (stop → stopp),
     * except w, x and y. Longer words (visit, open) are not doubled: stress decides there, and the
     * content lists the exceptions (prefer → preferred) as forms.
     */
    private static String doubled(String w) {
        int n = w.length();
        if (n < 3 || syllables(w) != 1) {
            return w;
        }
        char last = w.charAt(n - 1);
        boolean cvc =
                !isVowel(last)
                        && last != 'w'
                        && last != 'x'
                        && last != 'y'
                        && isVowel(w.charAt(n - 2))
                        && !isVowel(w.charAt(n - 3));
        return cvc ? w + last : w;
    }

    private static boolean endsWithConsonantY(String w) {
        return w.length() > 1 && w.endsWith("y") && !isVowel(w.charAt(w.length() - 2));
    }

    /** Vowel groups, ignoring a silent final e: a rough count that is right for short words. */
    private static int syllables(String w) {
        String s = w.endsWith("e") && w.length() > 2 ? w.substring(0, w.length() - 1) : w;
        int groups = 0;
        boolean inVowel = false;
        for (char c : s.toCharArray()) {
            boolean v = isVowel(c) || c == 'y';
            if (v && !inVowel) {
                groups++;
            }
            inVowel = v;
        }
        return Math.max(groups, 1);
    }

    private static boolean isVowel(char c) {
        return VOWELS.contains(c);
    }
}
