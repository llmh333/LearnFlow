package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class ChoiceBuilderTest {

    private static final List<String> POOL = List.of("a", "i", "u", "e", "o", "ka", "ki");

    @Test
    void options_containAnswerAndDistinctDistractors() {
        List<String> options = ChoiceBuilder.options("u", POOL, new Random(1));

        assertThat(options)
                .hasSize(ChoiceBuilder.OPTION_COUNT)
                .contains("u")
                .doesNotHaveDuplicates();
        assertThat(POOL).containsAll(options);
    }

    @Test
    void sameSeed_givesSameOptions() {
        assertThat(ChoiceBuilder.options("u", POOL, new Random(42)))
                .isEqualTo(ChoiceBuilder.options("u", POOL, new Random(42)));
    }

    @Test
    void smallPool_givesFewerOptionsWithoutDuplicates() {
        List<String> options =
                ChoiceBuilder.options("ji", List.of("ji", "ji", "zu"), new Random(1));

        assertThat(options).containsExactlyInAnyOrder("ji", "zu");
    }
}
