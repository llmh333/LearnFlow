package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.curriculum.engine.WordMatcher.Candidate;
import com.learnflow.backend.curriculum.engine.WordMatcher.Match;
import java.util.List;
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
    void startCharacters_coverEveryPositionAWordCouldStartFrom() {
        assertThat(WordMatcher.startCharacters("私は学生です。", 3)).containsExactly("私", "は", "学", "生");
    }
}
