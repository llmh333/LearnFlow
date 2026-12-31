package com.learnflow.backend.exam.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.learnflow.backend.exam.ExamCatalog;
import com.learnflow.backend.exam.engine.ExamPaper.Question;
import com.learnflow.backend.exam.engine.ExamPaper.Score;
import java.io.IOException;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class ExamPaperTest {

    private static final String PAPER =
            """
            key: ja.exam.test
            course: ja.course.n5
            title: Test
            pass: 80
            sections:
              - name: Words
                minutes: 20
                groups:
                  - name: Kanji
                    ask: Choose
                    tip: Practise
                    questions:
                      - { text: "この　{新聞}は", options: [a, b, c, d], answer: 1, why: because }
                      - { text: "東京[とうきょう]は", options: [a, b, c, d], answer: 2, why: because }
                      - { text: "３", options: [a, b, c, d], answer: 3, why: because }
              - name: Listening
                minutes: 30
                listening: true
                groups:
                  - name: Reply
                    ask: Choose
                    tip: Practise
                    spoken: true
                    questions:
                      - script: [{ who: man, text: "お国[くに]は" }]
                        options: [a, b, c]
                        answer: 3
                        why: because
                      - script: [{ who: woman, text: "はい" }]
                        options: [a, b, c]
                        answer: 1
                        why: because
            """;

    private final ExamPaper paper = ExamPaper.parse(PAPER);

    @Test
    void score_isTheShareOfRightAnswersOfEachPart() {
        Score score = paper.score(List.of(1, 2, 0, 3, 2), true);
        assertThat(score).isEqualTo(new Score(80, 30));
        assertThat(paper.passed(score)).isTrue();
    }

    @Test
    void withoutListening_thereIsNoVerdict() {
        Score score = paper.score(List.of(1, 2, 3, 0, 0), false);
        assertThat(score).isEqualTo(new Score(120, null));
        assertThat(paper.passed(score)).isNull();
    }

    @Test
    void passed_needsTheTotalAndEachMinimum() {
        assertThat(paper.passed(new Score(61, 19))).isTrue();
        assertThat(paper.passed(new Score(60, 19))).isFalse();
        assertThat(paper.passed(new Score(120, 18))).isFalse();
        assertThat(paper.passed(new Score(37, 60))).isFalse();
    }

    @Test
    void answersThatDoNotFit_areRefused() {
        assertThatThrownBy(() -> paper.score(List.of(1, 2), true))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> paper.score(List.of(5, 0, 0, 0, 0), true))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> paper.score(List.of(0, 0, 0, 4, 0), true))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void badPapers_areRefused() {
        for (String bad :
                List.of(
                        PAPER.replace("answer: 2", "answer: 5"),
                        PAPER.replace("[a, b, c, d], answer: 3", "[a, a, c, d], answer: 3"),
                        PAPER.replace("[とうきょう]", "[とうきょう"),
                        PAPER.replace("tip: Practise", "hint: Practise"),
                        PAPER.replace("listening: true", "listening: false"))) {
            assertThatThrownBy(() -> ExamPaper.parse(bad)).isInstanceOf(RuntimeException.class);
        }
    }

    /** Reading them checks the rules; a favourite position would let learners guess. */
    @Test
    void shippedPapers_spreadTheRightAnswers() throws IOException {
        List<ExamPaper> shipped = new ExamCatalog().all();
        assertThat(shipped).isNotEmpty();
        for (ExamPaper exam : shipped) {
            List<Integer> right = exam.questions().stream().map(Question::answer).toList();
            for (int position = 1; position <= 4; position++) {
                assertThat(Collections.frequency(right, position))
                        .as(exam.key() + " position " + position)
                        .isLessThanOrEqualTo(right.size() * 2 / 5);
            }
        }
    }
}
