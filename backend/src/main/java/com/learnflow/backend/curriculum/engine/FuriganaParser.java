package com.learnflow.backend.curriculum.engine;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Reads a sentence's furigana written in bracket form (D45): {@code 先生[せんせい]はあそこよ。}. A reading in
 * brackets annotates the run of characters right before it that are not kana, space or punctuation
 * (kanji, 々, Latin letters, digits), so okurigana stays plain: {@code 食[た]べる}. Pure; Japanese only.
 */
public final class FuriganaParser {

    /** A piece of the sentence: {@code reading} is null for plain text. */
    public record Segment(String text, String reading) {}

    private FuriganaParser() {}

    /**
     * @throws IllegalArgumentException when the brackets are malformed, a reading is empty or not
     *     kana, or a reading has no base to annotate
     */
    public static List<Segment> parse(String furigana) {
        List<Segment> segments = new ArrayList<>();
        StringBuilder plain = new StringBuilder();
        int i = 0;
        while (i < furigana.length()) {
            int cp = furigana.codePointAt(i);
            if (cp == ']') {
                throw new IllegalArgumentException("] without a matching [ at " + i);
            }
            if (cp != '[') {
                plain.appendCodePoint(cp);
                i += Character.charCount(cp);
                continue;
            }
            int close = furigana.indexOf(']', i);
            int nextOpen = furigana.indexOf('[', i + 1);
            if (close < 0 || (nextOpen >= 0 && nextOpen < close)) {
                throw new IllegalArgumentException("unclosed [ at " + i);
            }
            String reading = furigana.substring(i + 1, close);
            if (reading.isEmpty()) {
                throw new IllegalArgumentException("empty reading at " + i);
            }
            if (!reading.codePoints().allMatch(JapaneseRules::isKana)) {
                throw new IllegalArgumentException("reading [" + reading + "] must be kana only");
            }
            int baseStart = plain.length();
            while (baseStart > 0) {
                int prev = plain.codePointBefore(baseStart);
                if (!isBase(prev)) {
                    break;
                }
                baseStart -= Character.charCount(prev);
            }
            if (baseStart == plain.length()) {
                throw new IllegalArgumentException(
                        "reading [" + reading + "] has nothing to annotate before it");
            }
            if (baseStart > 0) {
                segments.add(new Segment(plain.substring(0, baseStart), null));
            }
            segments.add(new Segment(plain.substring(baseStart), reading));
            plain.setLength(0);
            i = close + 1;
        }
        if (!plain.isEmpty()) {
            segments.add(new Segment(plain.toString(), null));
        }
        return segments;
    }

    /**
     * Problems with a sentence's furigana: it must parse, spell exactly {@code text} without the
     * readings, give every kanji a reading and, when {@code reading} is set, spell it with the
     * readings (punctuation, spaces and hiragana/katakana differences ignored).
     */
    public static List<String> check(String furigana, String text, String reading) {
        List<Segment> segments;
        try {
            segments = parse(furigana);
        } catch (IllegalArgumentException e) {
            return List.of("furigana: " + e.getMessage());
        }
        List<String> errors = new ArrayList<>();
        String spelled = segments.stream().map(Segment::text).collect(Collectors.joining());
        if (!spelled.equals(text)) {
            errors.add("furigana must spell the text without readings, got " + spelled);
        }
        segments.stream()
                .filter(s -> s.reading() == null)
                .flatMap(s -> kanjiRuns(s.text()).stream())
                .forEach(run -> errors.add("furigana gives no reading for " + run));
        if (reading != null) {
            String read =
                    segments.stream()
                            .map(s -> s.reading() == null ? s.text() : s.reading())
                            .collect(Collectors.joining());
            if (!normalize(read).equals(normalize(reading))) {
                errors.add("furigana readings must spell the reading, got " + read);
            }
        }
        return errors;
    }

    /** Runs of consecutive kanji in plain text, e.g. 学校 in 先生は学校です. */
    private static List<String> kanjiRuns(String text) {
        List<String> runs = new ArrayList<>();
        StringBuilder run = new StringBuilder();
        text.codePoints()
                .forEach(cp -> {
                    if (Character.UnicodeScript.of(cp) == Character.UnicodeScript.HAN) {
                        run.appendCodePoint(cp);
                    } else if (!run.isEmpty()) {
                        runs.add(run.toString());
                        run.setLength(0);
                    }
                });
        if (!run.isEmpty()) {
            runs.add(run.toString());
        }
        return runs;
    }

    /** Katakana as hiragana, without punctuation or spaces. */
    static String normalize(String kana) {
        StringBuilder out = new StringBuilder();
        kana.codePoints()
                .filter(cp -> !Character.isWhitespace(cp) && !isPunctuation(cp))
                .map(cp -> cp >= 0x30A1 && cp <= 0x30F6 ? cp - 0x60 : cp)
                .forEach(out::appendCodePoint);
        return out.toString();
    }

    private static boolean isBase(int cp) {
        return !JapaneseRules.isKana(cp) && !Character.isWhitespace(cp) && !isPunctuation(cp);
    }

    private static boolean isPunctuation(int cp) {
        if (cp >= 0x3005 && cp <= 0x3007) {
            return false; // 々 〆 〇 behave like kanji
        }
        if (cp >= 0x3000 && cp <= 0x303F) {
            return true; // CJK symbols and punctuation: 、。「」〜…
        }
        return switch (Character.getType(cp)) {
            case Character.CONNECTOR_PUNCTUATION,
                    Character.DASH_PUNCTUATION,
                    Character.START_PUNCTUATION,
                    Character.END_PUNCTUATION,
                    Character.INITIAL_QUOTE_PUNCTUATION,
                    Character.FINAL_QUOTE_PUNCTUATION,
                    Character.OTHER_PUNCTUATION ->
                    true;
            default -> false;
        };
    }
}
