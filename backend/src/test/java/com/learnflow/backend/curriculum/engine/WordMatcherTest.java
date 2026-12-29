package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.curriculum.engine.WordMatcher.Candidate;
import com.learnflow.backend.curriculum.engine.WordMatcher.Match;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class WordMatcherTest {

    private static final Candidate WATASHI = new Candidate(1, "私", "わたし");
    private static final Candidate GAKUSEI = new Candidate(2, "学生", "がくせい");
    private static final Candidate GAKU = new Candidate(3, "学", "がく");
    private static final Candidate KORE = new Candidate(4, null, "これ");
    private static final Candidate DESU = new Candidate(5, null, "です");
    private static final Candidate TOIRE = new Candidate(6, null, "トイレ");
    private static final List<Candidate> ALL = List.of(WATASHI, GAKUSEI, GAKU, KORE, DESU, TOIRE);

    @Test
    void findsTheWordStartingAtTheTappedCharacter() {
        assertThat(WordMatcher.wordAt("私は学生です。", 0, ALL)).contains(new Match(0, 1, 1));
    }

    @Test
    void prefersTheLongestWordCoveringTheTap() {
        assertThat(WordMatcher.wordAt("私は学生です。", 2, ALL)).contains(new Match(2, 4, 2));
    }

    @Test
    void chinese_prefersTheLongestWrittenWord_andIgnoresPinyinReadings() {
        List<Candidate> zh =
                List.of(
                        new Candidate(10, "老", "lǎo"),
                        new Candidate(11, "老师", "lǎo shī"),
                        new Candidate(12, "师", "shī"));

        assertThat(WordMatcher.wordAt("他是老师。", 2, zh)).contains(new Match(2, 4, 11));
        assertThat(WordMatcher.wordAt("他是老师。", 3, zh)).contains(new Match(2, 4, 11));
        assertThat(WordMatcher.wordAt("shī", 0, zh)).contains(new Match(0, 3, 12));
    }

    @Test
    void findsTheWordWhenTheTapIsInsideIt() {
        assertThat(WordMatcher.wordAt("私は学生です。", 3, ALL)).contains(new Match(2, 4, 2));
        assertThat(WordMatcher.wordAt("トイレはあそこです。", 2, ALL)).contains(new Match(0, 3, 6));
    }

    @Test
    void matchesKanaOnlyWordsByReading() {
        assertThat(WordMatcher.wordAt("これは何ですか。", 1, ALL)).contains(new Match(0, 2, 4));
        assertThat(WordMatcher.wordAt("これは何ですか。", 5, ALL)).contains(new Match(4, 6, 5));
    }

    @Test
    void matchesAWrittenWordSpelledInKana() {
        assertThat(WordMatcher.wordAt("わたしはがくせいです。", 5, ALL)).contains(new Match(4, 8, 2));
    }

    @Test
    void prefersTheWrittenFormOverAReadingOfTheSameLength() {
        Candidate kanaOnly = new Candidate(9, null, "学生");
        assertThat(WordMatcher.wordAt("学生", 0, List.of(kanaOnly, GAKUSEI)))
                .contains(new Match(0, 2, 2));
    }

    @Test
    void isEmptyWhenNothingCoversTheTap() {
        assertThat(WordMatcher.wordAt("私は学生です。", 1, ALL)).isEmpty();
        assertThat(WordMatcher.wordAt("私は学生です。", 6, ALL)).isEmpty();
    }

    @Test
    void aOneCharacterReadingIsNotTheWord_butItsWrittenFormIs() {
        Candidate tooth = new Candidate(7, "歯", "は");

        assertThat(WordMatcher.wordAt("私は学生です。", 1, List.of(WATASHI, tooth))).isEmpty();
        assertThat(WordMatcher.wordAt("歯が痛い。", 0, List.of(WATASHI, tooth)))
                .contains(new Match(0, 1, 7));
    }

    @Test
    void startCharacters_coverEveryPositionAWordCouldStartFrom() {
        assertThat(WordMatcher.startCharacters("私は学生です。", 3)).containsExactly("私", "は", "学", "生");
    }

    private static final List<WordMatcher.SpacedCandidate> ENGLISH =
            List.of(
                    new WordMatcher.SpacedCandidate(
                            1, "go", List.of("went", "gone", "goes", "going")),
                    new WordMatcher.SpacedCandidate(2, "box", List.of("boxes")),
                    new WordMatcher.SpacedCandidate(3, "a", List.of()),
                    new WordMatcher.SpacedCandidate(4, "be", List.of("bed")),
                    new WordMatcher.SpacedCandidate(5, "bed", List.of("beds")),
                    new WordMatcher.SpacedCandidate(6, "do", List.of("does", "did")));

    private static Optional<WordMatcher.Match> english(String text, int offset) {
        return WordMatcher.tokenAt(text, offset).flatMap(t -> WordMatcher.wordAt(t, ENGLISH));
    }

    @Test
    void spaced_findsTheWholeWordUnderTheTap_byHeadwordOrForm() {
        String text = "She went home with two boxes.";
        assertThat(english(text, 5)).contains(new WordMatcher.Match(4, 8, 1));
        assertThat(english(text, 26)).contains(new WordMatcher.Match(23, 28, 2));
    }

    @Test
    void spaced_aWordInsideALongerWordIsNotFound() {
        assertThat(english("a cat", 3)).isEmpty();
        assertThat(english("a cat", 0)).contains(new WordMatcher.Match(0, 1, 3));
    }

    @Test
    void spaced_headwordBeatsAForm_andCaseIsIgnored() {
        assertThat(english("Bed time.", 1)).contains(new WordMatcher.Match(0, 3, 5));
        assertThat(english("Go!", 0)).contains(new WordMatcher.Match(0, 2, 1));
    }

    @Test
    void spaced_tokenKeepsInnerApostropheAndHyphen_butNotPunctuation() {
        assertThat(WordMatcher.tokenAt("I don't know.", 4))
                .contains(new WordMatcher.Token(2, 7, "don't"));
        assertThat(WordMatcher.tokenAt("a well-known 'word'", 5))
                .contains(new WordMatcher.Token(2, 12, "well-known"));
        assertThat(WordMatcher.tokenAt("a well-known 'word'", 15))
                .contains(new WordMatcher.Token(14, 18, "word"));
        assertThat(WordMatcher.tokenAt("a b", 1)).isEmpty();
    }
}
