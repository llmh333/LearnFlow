package com.learnflow.backend.curriculum.engine;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Finds the dictionary word under a tapped character of a sentence (D46). A word covers the tap
 * when its written form or its reading appears in the text at a position that spans the tap; the
 * longest such word wins, then a written-form match over a reading match, then the lower word id.
 * Positions are UTF-16 indexes, as a browser reports them. Inflected forms (食べます) only match the
 * part spelled like the dictionary form. Pure.
 */
public final class WordMatcher {

    /** Longest word, in UTF-16 units, the matcher looks back for. */
    public static final int MAX_WORD_LENGTH = 12;

    /** A dictionary word: {@code written} is null for words written in kana only. */
    public record Candidate(long id, String written, String reading) {}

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

    private static void hit(
            String text,
            int start,
            int offset,
            Candidate c,
            String form,
            boolean written,
            List<Hit> hits) {
        if (form == null || form.isEmpty() || !text.startsWith(form, start)) {
            return;
        }
        int end = start + form.length();
        if (end > offset) {
            hits.add(new Hit(new Match(start, end, c.id()), written));
        }
    }
}
