package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.learnflow.backend.curriculum.engine.FuriganaParser.Segment;
import org.junit.jupiter.api.Test;

class FuriganaParserTest {

    @Test
    void parse_attachesEachReadingToTheRunBeforeIt() {
        assertThat(FuriganaParser.parse("先生[せんせい]はあそこよ。"))
                .containsExactly(new Segment("先生", "せんせい"), new Segment("はあそこよ。", null));
    }

    @Test
    void parse_stopsTheBaseAtKanaSoOkuriganaStaysPlain() {
        assertThat(FuriganaParser.parse("私[わたし]の本[ほん]を食[た]べる"))
                .containsExactly(
                        new Segment("私", "わたし"),
                        new Segment("の", null),
                        new Segment("本", "ほん"),
                        new Segment("を", null),
                        new Segment("食", "た"),
                        new Segment("べる", null));
    }

    @Test
    void parse_acceptsLatinBasesAndTheIterationMark() {
        assertThat(FuriganaParser.parse("CD[シーディー]と人々[ひとびと]"))
                .containsExactly(
                        new Segment("CD", "シーディー"),
                        new Segment("と", null),
                        new Segment("人々", "ひとびと"));
    }

    @Test
    void parse_keepsPunctuationOutOfTheBase() {
        assertThat(FuriganaParser.parse("はい、日本[にほん]！"))
                .containsExactly(
                        new Segment("はい、", null), new Segment("日本", "にほん"), new Segment("！", null));
    }

    @Test
    void parse_rejectsMalformedBrackets() {
        assertThatThrownBy(() -> FuriganaParser.parse("先生[せんせい"))
                .hasMessageContaining("unclosed [");
        assertThatThrownBy(() -> FuriganaParser.parse("先生]")).hasMessageContaining("]");
        assertThatThrownBy(() -> FuriganaParser.parse("先生[]")).hasMessageContaining("empty");
        assertThatThrownBy(() -> FuriganaParser.parse("はい[はい]"))
                .hasMessageContaining("nothing to annotate");
        assertThatThrownBy(() -> FuriganaParser.parse("先生[sensei]")).hasMessageContaining("kana");
    }

    @Test
    void check_acceptsFuriganaMatchingTextAndReading() {
        assertThat(FuriganaParser.check("先生[せんせい]はあそこよ。", "先生はあそこよ。", "せんせいはあそこよ。")).isEmpty();
    }

    @Test
    void check_comparesReadingsIgnoringPunctuationAndKanaScript() {
        assertThat(FuriganaParser.check("あれは私[わたし]のCD[シーディー]です。", "あれは私のCDです。", "あれはわたしのしーでぃーです"))
                .isEmpty();
    }

    @Test
    void check_reportsTextThatDoesNotMatch() {
        assertThat(FuriganaParser.check("先生[せんせい]です。", "先生はあそこよ。", null))
                .singleElement()
                .asString()
                .contains("must spell the text");
    }

    @Test
    void check_reportsKanjiWithoutAReading() {
        assertThat(FuriganaParser.check("先生[せんせい]は学校です。", "先生は学校です。", null))
                .singleElement()
                .asString()
                .contains("学");
    }

    @Test
    void check_reportsReadingsThatDoNotMatch() {
        assertThat(FuriganaParser.check("先生[せんせ]はあそこよ。", "先生はあそこよ。", "せんせいはあそこよ。"))
                .singleElement()
                .asString()
                .contains("must spell the reading");
    }

    @Test
    void check_reportsParseErrors() {
        assertThat(FuriganaParser.check("先生[せんせい", "先生", null))
                .singleElement()
                .asString()
                .contains("unclosed [");
    }
}
