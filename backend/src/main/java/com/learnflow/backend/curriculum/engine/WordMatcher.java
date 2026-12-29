package com.learnflow.backend.curriculum.engine;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Finds the dictionary word under a tapped character of a sentence (D46). A word covers the tap
 * when its written form or its reading appears in the text at a position that spans the tap; the
 * longest such word wins, then a written-form match over a reading match, then the lower word id. A
 * one-character reading never matches: は in 私は is the particle, not 歯. Positions are UTF-16
 * indexes, as a browser reports them. Inflected forms (食べます) only match the part spelled like the
 * dictionary form. Pure.
 */
public final class WordMatcher {

    /** Longest word, in UTF-16 units, the matcher looks back for. */
    public static final int MAX_WORD_LENGTH = 12;

    /** A dictionary word: {@code written} is null for words written in kana only. */
    public record Candidate(long id, String written, String reading) {}

    /** A dictionary word of a language with spaces: headword plus inflected forms, lower case. */
    public record SpacedCandidate(long id, String written, List<String> forms) {}

    /** The whole word under a tap in a language with spaces, as typed and lower-cased. */
    public record Token(int start, int end, String word) {}

    /** {@code text.substring(start, end)} is the word {@code wordId}. */
    public record Match(int start, int end, long wordId) {}

    private record Hit(Match match, boolean written) {}

    private WordMatcher() {}

    /**
     * Characters a covering word can start with: every character from {@link #MAX_WORD_LENGTH} - 1
     * units before the tap up to the tap, in text order. Callers load candidates by these.
     */
    public static Set<String> startCharacters(String text, int offset) {
        Set<String> starts = new LinkedHashSet<>();
        int from = Math.max(0, offset - MAX_WORD_LENGTH + 1);
        for (int i = from; i <= offset && i < text.length(); ) {
            int cp = text.codePointAt(i);
            starts.add(new String(Character.toChars(cp)));
            i += Character.charCount(cp);
        }
        return starts;
    }

    public static Optional<Match> wordAt(String text, int offset, List<Candidate> candidates) {
        List<Hit> hits = new ArrayList<>();
        int from = Math.max(0, offset - MAX_WORD_LENGTH + 1);
        for (int start = from; start <= offset; start++) {
            for (Candidate c : candidates) {
                hit(text, start, offset, c, c.written(), true, hits);
                hit(text, start, offset, c, c.reading(), false, hits);
            }
        }
        return hits.stream()
                .min(
                        Comparator.<Hit>comparingInt(h -> -(h.match().end() - h.match().start()))
                                .thenComparing(h -> !h.written())
                                .thenComparingLong(h -> h.match().wordId()))
                .map(Hit::match);
    }

    /**
     * The word under {@code offset} in a language with spaces between words (D74): a run of
     * letters, joined by an apostrophe or hyphen inside it (don't, well-known). Empty when the tap
     * is on a space or punctuation.
     */
    public static Optional<Token> tokenAt(String text, int offset) {
        if (offset < 0 || offset >= text.length() || !Character.isLetter(text.charAt(offset))) {
            return Optional.empty();
        }
        int start = offset;
        while (start > 0 && inWord(text, start - 1)) {
            start--;
        }
        int end = offset + 1;
        while (end < text.length() && inWord(text, end)) {
            end++;
        }
        while (!Character.isLetter(text.charAt(start))) {
            start++;
        }
        while (!Character.isLetter(text.charAt(end - 1))) {
            end--;
        }
        return Optional.of(
                new Token(start, end, text.substring(start, end).toLowerCase(Locale.ROOT)));
    }

    /**
     * The word whose headword or one of whose forms is the tapped word: a headword match wins over
     * a form match (bed over be + d), then the lower word id.
     */
    public static Optional<Match> wordAt(Token token, List<SpacedCandidate> candidates) {
        return candidates.stream()
                .filter(c -> isHeadword(c, token) || c.forms().contains(token.word()))
                .min(
                        Comparator.<SpacedCandidate, Boolean>comparing(c -> !isHeadword(c, token))
                                .thenComparingLong(SpacedCandidate::id))
                .map(c -> new Match(token.start(), token.end(), c.id()));
    }

    private static boolean isHeadword(SpacedCandidate c, Token token) {
        return c.written() != null && c.written().toLowerCase(Locale.ROOT).equals(token.word());
    }

    private static boolean inWord(String text, int i) {
        char c = text.charAt(i);
        return Character.isLetter(c) || c == '\'' || c == '\u2019' || c == '-';
    }

    private static void hit(
            String text,
            int start,
            int offset,
            Candidate c,
            String form,
            boolean written,
            List<Hit> hits) {
        if (form == null
                || form.isEmpty()
                || (!written && c.written() != null && form.length() == 1)
                || !text.startsWith(form, start)) {
            return;
        }
        int end = start + form.length();
        if (end > offset) {
            hits.add(new Hit(new Match(start, end, c.id()), written));
        }
    }
}
