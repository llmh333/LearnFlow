package com.learnflow.backend.curriculum.engine;

import com.learnflow.backend.curriculum.domain.ReadingKind;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class JapaneseRules implements LanguageRules {

    @Override
    public String code() {
        return "ja";
    }

    @Override
    public List<String> levels() {
        return List.of("N5", "N4", "N3", "N2", "N1");
    }

    @Override
    public boolean isValidReading(String reading) {
        return reading != null
                && !reading.isBlank()
                && reading.codePoints().allMatch(JapaneseRules::isKana);
    }

    @Override
    public String readingRule() {
        return "kana only";
    }

    @Override
    public Set<ReadingKind> characterReadingKinds() {
        return Set.of(ReadingKind.ON, ReadingKind.KUN);
    }

    @Override
    public List<String> checkFurigana(String furigana, String text, String reading) {
        return FuriganaParser.check(furigana, text, reading);
    }

    @Override
    public boolean usesKana() {
        return true;
    }

    @Override
    public boolean separatesWords() {
        return false;
    }

    /** Recall is typed in kana; a word with kanji is also asked for its reading (D24). */
    @Override
    public WordQuestions wordQuestions() {
        return WordQuestions.READING;
    }

    @Override
    public List<String> inflections(String written, List<String> partOfSpeech) {
        return List.of();
    }

    static boolean isHiragana(int cp) {
        return cp >= 0x3041 && cp <= 0x309F;
    }

    static boolean isKatakana(int cp) {
        return cp >= 0x30A0 && cp <= 0x30FF;
    }

    static boolean isKana(int cp) {
        return isHiragana(cp) || isKatakana(cp);
    }

    /**
     * N5 particles, demonstratives (こそあど) and the copula endings taught so far; a class too small
     * for four options is filled from the earlier classes (particles first).
     */
    @Override
    public List<List<String>> grammarClozeClasses() {
        return List.of(
                List.of("は", "が", "を", "に", "で", "へ", "と", "も", "の", "か"),
                List.of("これ", "それ", "あれ", "どれ", "この", "その", "あの", "どの", "ここ", "そこ", "あそこ", "どこ"),
                List.of("です", "ですか"));
    }

    /**
     * Pairs that are both grammatical in the example sentences and that a learner at N5 cannot tell
     * apart from the translation (content review of D63): は/が, の/と, へ/に (駅へ行く, 駅に行く), これ/ここ
     * ("đây"), それ/そこ, あれ/あそこ, and か after です (ですか).
     */
    @Override
    public Map<String, Set<String>> grammarClozeExclusions() {
        return Map.ofEntries(
                Map.entry("は", Set.of("が")),
                Map.entry("が", Set.of("は")),
                Map.entry("の", Set.of("と")),
                Map.entry("へ", Set.of("に")),
                Map.entry("に", Set.of("へ")),
                Map.entry("これ", Set.of("ここ")),
                Map.entry("ここ", Set.of("これ")),
                Map.entry("それ", Set.of("そこ")),
                Map.entry("そこ", Set.of("それ")),
                Map.entry("あれ", Set.of("あそこ")),
                Map.entry("あそこ", Set.of("あれ")),
                Map.entry("です", Set.of("か")),
                Map.entry("ですか", Set.of("か")));
    }
}
