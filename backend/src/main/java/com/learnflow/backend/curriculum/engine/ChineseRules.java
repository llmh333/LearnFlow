package com.learnflow.backend.curriculum.engine;

import com.learnflow.backend.curriculum.domain.ReadingKind;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Mandarin Chinese (R9): HSK levels, tone-marked Pinyin as a word's reading with syllables
 * separated by spaces (D83), no word separators in text (D85) and no inflection.
 */
public final class ChineseRules implements LanguageRules {

    /** Lower-case latin letters, tone-marked vowels (ā á ǎ à …, ü ǖ ǘ ǚ ǜ), single spaces. */
    private static final Pattern PINYIN =
            Pattern.compile("[a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ']+( [a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ']+)*");

    @Override
    public String code() {
        return "zh";
    }

    @Override
    public List<String> levels() {
        return List.of("HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6");
    }

    @Override
    public boolean isValidReading(String reading) {
        return reading != null && PINYIN.matcher(reading).matches();
    }

    @Override
    public String readingRule() {
        return "tone-marked Pinyin, syllables separated by a space, e.g. nǐ hǎo";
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
        return false;
    }

    @Override
    public WordQuestions wordQuestions() {
        return WordQuestions.PINYIN;
    }

    @Override
    public List<String> inflections(String written, List<String> partOfSpeech) {
        return List.of();
    }

    /** Particles, prepositions, adverbs, pronouns, be/have and question words (D86). */
    @Override
    public List<List<String>> grammarClozeClasses() {
        return List.of(
                List.of("的", "了", "吗", "呢", "吧"),
                List.of("在", "从", "到", "跟"),
                List.of("不", "没", "很", "都", "也", "就", "还"),
                List.of("我", "你", "他", "她", "它", "们"),
                List.of("是", "有"),
                List.of("什么", "谁", "哪", "怎么", "几", "多少"));
    }

    /**
     * Options the translation cannot tell apart: 不 and 没 both translate to "not", and 他 / 她 / 它 are
     * all "he / she / it" in speech. 吧 also makes a question of a statement, as 吗 does.
     */
    @Override
    public Map<String, Set<String>> grammarClozeExclusions() {
        return Map.of(
                "吗", Set.of("吧"),
                "不", Set.of("没"),
                "没", Set.of("不"),
                "他", Set.of("她", "它"),
                "她", Set.of("他", "它"),
                "它", Set.of("他", "她"));
    }
}
