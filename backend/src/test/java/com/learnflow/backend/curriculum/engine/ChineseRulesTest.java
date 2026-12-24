package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ChineseRulesTest {

    private final ChineseRules rules = new ChineseRules();

    @Test
    void isRegisteredWithHskLevels() {
        assertThat(LanguageRules.forCode("zh")).containsInstanceOf(ChineseRules.class);
        assertThat(rules.levels()).containsExactly("HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6");
        assertThat(rules.separatesWords()).isFalse();
        assertThat(rules.usesKana()).isFalse();
        assertThat(rules.wordQuestions()).isEqualTo(WordQuestions.PINYIN);
        assertThat(rules.inflections("你", java.util.List.of("pronoun"))).isEmpty();
    }

    @Test
    void reading_isTonedPinyinWithSingleSpaces() {
        assertThat(rules.isValidReading("nǐ hǎo")).isTrue();
        assertThat(rules.isValidReading("nǚ'ér")).isTrue();
        assertThat(rules.isValidReading("lǜ")).isTrue();
        assertThat(rules.isValidReading("ma")).isTrue(); // neutral tone has no mark
        assertThat(rules.isValidReading("ni3 hao3")).isFalse(); // tone numbers
        assertThat(rules.isValidReading("你好")).isFalse();
        assertThat(rules.isValidReading("Nǐ hǎo")).isFalse();
        assertThat(rules.isValidReading("nǐ  hǎo")).isFalse();
        assertThat(rules.isValidReading(" nǐ")).isFalse();
        assertThat(rules.isValidReading("")).isFalse();
        assertThat(rules.isValidReading(null)).isFalse();
    }

    @Test
    void furigana_isRejected() {
        assertThat(rules.checkFurigana("x", "x", null)).isNotEmpty();
    }

    @Test
    void clozeNeverOffersNotAgainstNot() {
        assertThat(rules.grammarClozeExclusions().get("不")).contains("没");
    }
}
