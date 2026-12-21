package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class EnglishRulesTest {

    private final EnglishRules rules = new EnglishRules();

    @Test
    void isRegisteredWithCefrLevels() {
        assertThat(LanguageRules.forCode("en")).containsInstanceOf(EnglishRules.class);
        assertThat(rules.levels()).containsExactly("A1", "A2", "B1", "B2", "C1", "C2");
        assertThat(rules.separatesWords()).isTrue();
        assertThat(rules.usesKana()).isFalse();
        assertThat(rules.wordQuestions()).isEqualTo(WordQuestions.SPELLING);
    }

    @Test
    void reading_isIpaWithoutSlashesOrCapitals() {
        assertThat(rules.isValidReading("ˈwɔtɚ")).isTrue();
        assertThat(rules.isValidReading("θæŋk ju")).isTrue();
        assertThat(rules.isValidReading("ˈbʌtn̩")).isTrue();
        assertThat(rules.isValidReading("/ˈwɔtɚ/")).isFalse();
        assertThat(rules.isValidReading("Water")).isFalse();
        assertThat(rules.isValidReading(" ɡoʊ")).isFalse();
        assertThat(rules.isValidReading("")).isFalse();
        assertThat(rules.isValidReading(null)).isFalse();
    }

    @Test
    void furigana_isRejected() {
        assertThat(rules.checkFurigana("x", "x", null)).isNotEmpty();
    }

    @Test
    void nouns_takeRegularPlurals() {
        assertThat(rules.inflections("book", List.of("noun"))).containsExactly("books");
        assertThat(rules.inflections("box", List.of("noun"))).containsExactly("boxes");
        assertThat(rules.inflections("watch", List.of("noun"))).containsExactly("watches");
        assertThat(rules.inflections("city", List.of("noun"))).containsExactly("cities");
        assertThat(rules.inflections("day", List.of("noun"))).containsExactly("days");
    }

    @Test
    void verbs_takeThirdPersonPastAndIng() {
        assertThat(rules.inflections("work", List.of("verb")))
                .containsExactly("works", "worked", "working");
        assertThat(rules.inflections("live", List.of("verb")))
                .containsExactly("lives", "lived", "living");
        assertThat(rules.inflections("stop", List.of("verb")))
                .containsExactly("stops", "stopped", "stopping");
        assertThat(rules.inflections("study", List.of("verb")))
                .containsExactly("studies", "studied", "studying");
        assertThat(rules.inflections("go", List.of("verb")))
                .containsExactly("goes", "goed", "going");
        assertThat(rules.inflections("see", List.of("verb")))
                .containsExactly("sees", "seed", "seeing");
        assertThat(rules.inflections("visit", List.of("verb")))
                .containsExactly("visits", "visited", "visiting");
        assertThat(rules.inflections("play", List.of("verb")))
                .containsExactly("plays", "played", "playing");
    }

    @Test
    void shortAdjectives_compare_longOnesAndPhrasesDoNot() {
        assertThat(rules.inflections("big", List.of("adjective")))
                .containsExactly("bigger", "biggest");
        assertThat(rules.inflections("nice", List.of("adjective")))
                .containsExactly("nicer", "nicest");
        assertThat(rules.inflections("beautiful", List.of("adjective"))).isEmpty();
        assertThat(rules.inflections("look at", List.of("verb"))).isEmpty();
        assertThat(rules.inflections("hello", List.of("interjection"))).isEmpty();
    }

    @Test
    void clozeClasses_holdEveryExcludedWord() {
        List<String> all = rules.grammarClozeClasses().stream().flatMap(List::stream).toList();
        rules.grammarClozeExclusions()
                .forEach((answer, excluded) -> {
                    assertThat(all).contains(answer);
                    assertThat(all).containsAll(excluded);
                });
    }
}
