package com.learnflow.backend.ai.context;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.domain.MistakeSource;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class LearnerContextTest {

    private static WordItemResponse word(int i) {
        return new WordItemResponse(
                (long) i,
                "ja.word." + i,
                "ja",
                "語" + i,
                "ご" + i,
                List.of("nghĩa " + i),
                List.of(),
                "N5",
                null);
    }

    private static final GrammarItemResponse GRAMMAR =
            new GrammarItemResponse(
                    1L, "ja.grammar.wa", "N は N です", "là", null, "N5", List.of(), List.of());

    private static final MistakeResponse MISTAKE =
            new MistakeResponse(
                    1L,
                    MistakeSource.AI_CONVERSATION,
                    null,
                    null,
                    null,
                    null,
                    "私が学生",
                    "私は学生",
                    null,
                    1,
                    0,
                    null,
                    null,
                    null);

    @Test
    void render_listsEverySectionInPriorityOrder() {
        String text =
                new LearnerContext(
                                "ja",
                                "N5",
                                "Chào hỏi",
                                List.of(word(1)),
                                List.of(GRAMMAR),
                                List.of(MISTAKE))
                        .render();

        assertThat(text)
                .startsWith("Learner level: N5\nCurrent unit: Chào hỏi\n")
                .contains("- 語1 / ご1: nghĩa 1")
                .contains("- ja.grammar.wa: N は N です")
                .endsWith("- 私が学生");
        assertThat(text.indexOf("語1")).isLessThan(text.indexOf("ja.grammar.wa"));
        assertThat(text.indexOf("ja.grammar.wa")).isLessThan(text.indexOf("私が学生"));
    }

    @Test
    void render_skipsEmptySections() {
        assertThat(LearnerContext.basic("ja", "N5").render()).isEqualTo("Learner level: N5");
    }

    @Test
    void render_cutsLowerPriorityItemsOnceTheBudgetIsSpent() {
        List<WordItemResponse> words =
                IntStream.range(0, 200).mapToObj(LearnerContextTest::word).toList();

        String text =
                new LearnerContext("ja", "N5", null, words, List.of(GRAMMAR), List.of(MISTAKE))
                        .render();

        assertThat(text.length()).isLessThanOrEqualTo(LearnerContext.MAX_CHARS);
        assertThat(text).contains("語0").doesNotContain("ja.grammar.wa").doesNotContain("私が");
        assertThat(text).doesNotEndWith(":");
    }

    @Test
    void render_exerciseMistakeShowsSentenceSkill() {
        MistakeResponse exercise =
                new MistakeResponse(
                        2L,
                        MistakeSource.EXERCISE,
                        Skill.LISTENING,
                        new com.learnflow.backend.curriculum.dto.response.SentenceItemResponse(
                                1L, "k", "おはよう", null, null, null),
                        null,
                        null,
                        null,
                        null,
                        null,
                        1,
                        0,
                        null,
                        null,
                        null);

        assertThat(
                        new LearnerContext(
                                        "ja", "N5", null, List.of(), List.of(), List.of(exercise))
                                .render())
                .endsWith("- おはよう (LISTENING)");
    }
}
