package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.srs.engine.GrammarCloze.Cloze;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.Test;

class GrammarClozeTest {

    private static final List<List<String>> CLASSES =
            List.of(
                    List.of("は", "が", "を", "に", "で", "も", "の", "か", "と"),
                    List.of("これ", "それ", "あれ", "どれ", "ここ", "そこ", "あそこ"),
                    List.of("です", "ですか", "でした", "じゃありません"));
    private static final Map<String, Set<String>> EXCLUDED =
            Map.of("は", Set.of("が"), "の", Set.of("と"));

    @Test
    void fixedParts_dropPlaceholdersAndTilde_andGroupAlternatives() {
        assertThat(GrammarCloze.fixedParts("N1 は N2 です"))
                .containsExactly(List.of("は"), List.of("です"));
        assertThat(GrammarCloze.fixedParts("～ですか")).containsExactly(List.of("ですか"));
        assertThat(GrammarCloze.fixedParts("これ／それ／あれ は N です"))
                .containsExactly(List.of("これ", "それ", "あれ"), List.of("は"), List.of("です"));
        assertThat(GrammarCloze.fixedParts("ここ／そこ／あそこ は N です・N は ここ／そこ／あそこ です"))
                .containsExactly(List.of("ここ", "そこ", "あそこ"), List.of("は"), List.of("です"));
    }

    @Test
    void hidesAPartThatOccursOnce_andTheVariantPicksWhich() {
        Cloze first = GrammarCloze.of("N1 は N2 です", "私は学生です。", CLASSES, EXCLUDED, 0, new Random(1));
        assertThat(first.before()).isEqualTo("私");
        assertThat(first.answer()).isEqualTo("は");
        assertThat(first.after()).isEqualTo("学生です。");

        Cloze second =
                GrammarCloze.of("N1 は N2 です", "私は学生です。", CLASSES, EXCLUDED, 1, new Random(1));
        assertThat(second.answer()).isEqualTo("です");
        assertThat(second.before() + second.answer() + second.after()).isEqualTo("私は学生です。");
    }

    @Test
    void optionsHaveTheAnswer_siblingsFirst_andNothingInsideOrAroundIt() {
        Cloze cloze =
                GrammarCloze.of("これ／それ／あれ は N です", "それは本です。", CLASSES, EXCLUDED, 0, new Random(7));

        assertThat(cloze.answer()).isEqualTo("それ");
        assertThat(cloze.options()).hasSize(4).contains("それ", "これ", "あれ").doesNotHaveDuplicates();

        Cloze desu = GrammarCloze.of("N1 は N2 です", "私は学生です。", CLASSES, EXCLUDED, 1, new Random(3));
        assertThat(desu.answer()).isEqualTo("です");
        assertThat(desu.options()).doesNotContain("ですか");
    }

    @Test
    void noPartOnceInTheSentence_isNoCloze() {
        assertThat(GrammarCloze.of("N も", "これも本も高いです。", CLASSES, EXCLUDED, 0, new Random(1)))
                .isNull();
        assertThat(GrammarCloze.of("N1 の N2", "本です。", CLASSES, EXCLUDED, 0, new Random(1)))
                .isNull();
    }

    @Test
    void aPartInsideALongerOneInTheSentence_isNotHidden() {
        String pattern = "ここ／そこ／あそこ は N です";
        for (int variant = 0; variant < 4; variant++) {
            Cloze cloze =
                    GrammarCloze.of(
                            pattern, "トイレはあそこです。", CLASSES, EXCLUDED, variant, new Random(1));
            assertThat(cloze.answer()).isNotEqualTo("そこ");
            assertThat(cloze.before()).doesNotEndWith("あ");
        }
    }

    @Test
    void optionsComeFromTheAnswersClass_withoutExcludedOnes() {
        for (int seed = 0; seed < 20; seed++) {
            Cloze wa =
                    GrammarCloze.of(
                            "N1 は N2 です", "私は学生です。", CLASSES, EXCLUDED, 0, new Random(seed));
            assertThat(wa.answer()).isEqualTo("は");
            assertThat(wa.options()).doesNotContain("が").isSubsetOf(CLASSES.getFirst());

            Cloze kore =
                    GrammarCloze.of(
                            "これ／それ／あれ は N です", "これは机です。", CLASSES, EXCLUDED, 0, new Random(seed));
            assertThat(kore.options()).isSubsetOf(CLASSES.get(1));
        }
    }
}
