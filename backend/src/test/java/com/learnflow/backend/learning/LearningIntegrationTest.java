package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.domain.PassageKind;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.dto.response.UnitTestResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Kana course from the shipped content YAML (drafts are imported in the test profile). */
class LearningIntegrationTest extends AbstractIntegrationTest {

    private static final String COURSE = "/api/v1/learning/courses/ja.course.kana";
    private static final String FIRST = "ja.kana.u01.l01";
    private static final String SECOND = "ja.kana.u01.l02";

    @LocalServerPort private int port;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "learn-" + System.nanoTime() + "@example.com",
                                "password123",
                                "password123",
                                "Learner",
                                "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private CompleteLessonResponse complete(String token, String lessonKey) {
        return client().post()
                .uri("/api/v1/learning/lessons/" + lessonKey + "/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(CompleteLessonResponse.class)
                .returnResult()
                .getResponseBody();
    }

    @Test
    void endpoints_withoutToken_return401() {
        client().get().uri(COURSE).exchange().expectStatus().isUnauthorized();
        client().get()
                .uri("/api/v1/learning/kana?script=hiragana")
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void newUser_hasOnlyTheFirstKanaLessonOpen() {
        String token = register();

        CourseProgressResponse course =
                client().get()
                        .uri(COURSE)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(CourseProgressResponse.class)
                        .returnResult()
                        .getResponseBody();

        assertThat(course.nextLessonKey()).isEqualTo(FIRST);
        assertThat(course.units()).hasSize(6);
        assertThat(course.units().getFirst().lessons().get(0).state())
                .isEqualTo(LessonState.AVAILABLE);
        assertThat(course.units().getFirst().lessons().get(1).state())
                .isEqualTo(LessonState.LOCKED);
    }

    @Test
    void lockedLesson_is409_andUnknownLesson_is404() {
        String token = register();

        client().get()
                .uri("/api/v1/learning/lessons/" + SECOND)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isEqualTo(409);
        client().get()
                .uri("/api/v1/learning/lessons/ja.kana.u99.l99")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isNotFound();
    }

    @Test
    void completingALesson_createsCardsOpensTheNextAndShowsOnTheChart() {
        String token = register();

        LessonResponse lesson =
                client().get()
                        .uri("/api/v1/learning/lessons/" + FIRST)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(LessonResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(lesson.kana())
                .extracting(k -> k.character())
                .containsExactly("あ", "い", "う", "え", "お");

        CompleteLessonResponse done = complete(token, FIRST);
        assertThat(done.newCards()).isEqualTo(5);
        assertThat(done.nextLessonKey()).isEqualTo(SECOND);

        List<KanaProgressResponse> chart =
                client().get()
                        .uri("/api/v1/learning/kana?script=hiragana")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(new ParameterizedTypeReference<List<KanaProgressResponse>>() {})
                        .returnResult()
                        .getResponseBody();
        assertThat(chart).hasSize(104);
        assertThat(chart.subList(0, 5)).allMatch(c -> c.mastery() == Mastery.LEARNING);
        assertThat(chart.get(5).mastery()).isEqualTo(Mastery.NOT_STARTED);
    }

    @Test
    void dailyNewItemLimit_blocksTheThirdLessonOfTheDay() {
        String token = register();
        complete(token, FIRST);
        complete(token, SECOND);

        client().post()
                .uri("/api/v1/learning/lessons/ja.kana.u01.l03/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90))
                .exchange()
                .expectStatus()
                .isEqualTo(409);
    }

    @Test
    void completeWithInvalidScore_is400() {
        String token = register();

        client().post()
                .uri("/api/v1/learning/lessons/" + FIRST + "/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 150))
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.score")
                .exists();
    }

    @Test
    void passingThePlacementTest_skipsTheWholeUnit() {
        String token = register();
        unitTask(token).expectStatus().isEqualTo(409);

        client().get()
                .uri(COURSE + "/units/ja.kana.u01/test")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.lessons[*].kana[*]")
                .value(kana -> assertThat((List<?>) kana).hasSize(46))
                .jsonPath("$.passScore")
                .isEqualTo(80);

        TestOutResponse result =
                client().post()
                        .uri(COURSE + "/units/ja.kana.u01/test-out")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .body(Map.of("score", 95))
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(TestOutResponse.class)
                        .returnResult()
                        .getResponseBody();

        assertThat(result.passed()).isTrue();
        assertThat(result.testedOutLessonKeys()).hasSize(10);
        assertThat(result.nextLessonKey()).isEqualTo("ja.kana.u02.l01");

        // The task closing the unit is open now (D115), its sentences in the order written.
        unitTask(token)
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.steps.length()")
                .isEqualTo(2)
                .jsonPath("$.listen[0].text")
                .isEqualTo("うみ")
                .jsonPath("$.model[4].text")
                .isEqualTo("ふね");
        client().get()
                .uri(COURSE + "/units/ja.kana.u01/task")
                .exchange()
                .expectStatus()
                .isUnauthorized();

        // 46 tested-out kana must not use up the daily limit of 10 new items.
        client().post()
                .uri("/api/v1/learning/lessons/ja.kana.u02.l01/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90))
                .exchange()
                .expectStatus()
                .isOk();
    }

    private RestTestClient.ResponseSpec unitTask(String token) {
        return client().get()
                .uri(COURSE + "/units/ja.kana.u01/task")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }

    @Test
    void unitTest_hasTheLessonsAndGrammarQuestions_untilTheUnitIsDone() {
        String token = register();
        // Units 0 and 1 of N5: only unit 1 has grammar.
        for (String unit : List.of("ja.n5.u00", "ja.n5.u01")) {
            String uri = "/api/v1/learning/courses/ja.course.n5/units/" + unit + "/test";
            UnitTestResponse test =
                    client().get()
                            .uri(uri)
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .exchange()
                            .expectStatus()
                            .isOk()
                            .expectBody(UnitTestResponse.class)
                            .returnResult()
                            .getResponseBody();
            assertThat(test.lessons()).isNotEmpty();
            if (unit.endsWith("u01")) {
                assertThat(test.grammarQuestions())
                        .isNotEmpty()
                        .allSatisfy(q -> {
                            assertThat(q.options()).contains(q.answer());
                            assertThat(q.cloze().before() + q.answer() + q.cloze().after())
                                    .isEqualTo(q.sentence().text());
                        });
            } else {
                assertThat(test.grammarQuestions()).isEmpty();
            }
            client().post()
                    .uri(uri + "-out")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .body(Map.of("score", 90))
                    .exchange()
                    .expectStatus()
                    .isOk();
            client().get()
                    .uri(uri)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .exchange()
                    .expectStatus()
                    .isEqualTo(409);
        }
    }

    @Test
    void kanaChart_withUnknownScript_is400() {
        String token = register();

        client().get()
                .uri("/api/v1/learning/kana?script=romaji")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.script")
                .exists();
    }

    @Test
    void n5Lesson_listsItsWordsInLessonOrder() {
        String token = register();

        LessonResponse lesson =
                client().get()
                        .uri("/api/v1/learning/lessons/ja.n5.u00.l01")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(LessonResponse.class)
                        .returnResult()
                        .getResponseBody();

        assertThat(lesson.kana()).isEmpty();
        assertThat(lesson.words())
                .extracting(w -> w.reading())
                .containsExactly("きって", "きっぷ", "がっこう", "いっしょ", "ちょっと", "もっと", "コップ", "ポケット");
        assertThat(lesson.words().getFirst().meaningsVi()).isNotEmpty();
    }

    @Test
    void n5Lesson_includesItsPassageWithFurigana() {
        String token = register();
        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 95))
                .exchange()
                .expectStatus()
                .isOk();

        LessonResponse lesson =
                client().get()
                        .uri("/api/v1/learning/lessons/ja.n5.u02.l01")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(LessonResponse.class)
                        .returnResult()
                        .getResponseBody();

        assertThat(lesson.passage()).isNotNull();
        assertThat(lesson.passage().kind()).isEqualTo(PassageKind.DIALOGUE);
        assertThat(lesson.passage().lines())
                .first()
                .satisfies(line -> {
                    assertThat(line.speaker()).isEqualTo("Mai");
                    assertThat(line.sentence().text()).isEqualTo("これは何ですか。");
                    assertThat(line.sentence().furigana()).isEqualTo("これは何[なん]ですか。");
                });
        assertThat(lesson.sentences()).extracting(s -> s.furigana()).contains("それは辞書[じしょ]です。");
    }

    private RestTestClient.ResponseSpec postAttempts(String token, Object body) {
        return client().post()
                .uri("/api/v1/learning/skill-attempts")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange();
    }

    @Test
    void skillAttempts_countInTheProgressSkills() {
        String token = register();

        postAttempts(
                        token,
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill", "SPEAKING",
                                                "lessonKey", "ja.n5.u01.l01",
                                                "score", 70),
                                        Map.of("skill", "SPEAKING", "score", 90),
                                        Map.of("skill", "LISTENING"))))
                .expectStatus()
                .isNoContent();

        ProgressResponse progress =
                client().get()
                        .uri("/api/v1/learning/progress")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(ProgressResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(progress.skills())
                .extracting(s -> s.skill(), s -> s.score(), s -> s.count())
                .containsExactly(
                        tuple(Skill.SPEAKING, 80, 2L),
                        tuple(Skill.LISTENING, null, 0L),
                        tuple(Skill.READING, null, 0L),
                        tuple(Skill.WRITING, null, 0L));
        // No review answered yet: memory has no rate (D54).
        assertThat(progress.memory().answers()).isZero();
        assertThat(progress.memory().rate()).isNull();
    }

    @Test
    void skillAttempts_rejectBadInput() {
        String token = register();

        client().post()
                .uri("/api/v1/learning/skill-attempts")
                .body(Map.of("attempts", List.of(Map.of("skill", "READING", "score", 50))))
                .exchange()
                .expectStatus()
                .isUnauthorized();
        postAttempts(token, Map.of("attempts", List.of()))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.attempts")
                .exists();
        postAttempts(token, Map.of("attempts", List.of(Map.of("skill", "READING", "score", 101))))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors['attempts[0].score']")
                .exists();
        postAttempts(
                        token,
                        Map.of(
                                "attempts",
                                List.of(Map.of("skill", "READING", "lessonKey", "ja.n5.u99.l99"))))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.attempts")
                .exists();
        postAttempts(
                        token,
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill", "READING",
                                                "sentenceId", 1,
                                                "kanaId", 1,
                                                "score", 50))))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.attempts")
                .exists();
    }

    private TodayResponse today(String token) {
        return client().get()
                .uri("/api/v1/learning/today")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(TodayResponse.class)
                .returnResult()
                .getResponseBody();
    }

    @Test
    void todayAndProgress_withoutToken_return401() {
        client().get().uri("/api/v1/learning/today").exchange().expectStatus().isUnauthorized();
        client().get().uri("/api/v1/learning/progress").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void newUser_todayStartsWithTheFirstKanaLesson_andStudyingStartsTheStreak() {
        String token = register();

        TodayResponse before = today(token);
        assertThat(before.courseKey()).isEqualTo("ja.course.kana");
        assertThat(before.streak().current()).isZero();
        assertThat(before.steps())
                .singleElement()
                .satisfies(s -> {
                    assertThat(s.lessonKey()).isEqualTo(FIRST);
                    assertThat(s.done()).isFalse();
                });

        client().post()
                .uri("/api/v1/learning/lessons/" + FIRST + "/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90, "durationSeconds", 120))
                .exchange()
                .expectStatus()
                .isOk();

        TodayResponse after = today(token);
        assertThat(after.streak().current()).isEqualTo(1);
        assertThat(after.streak().studiedToday()).isTrue();
        assertThat(after.minutesToday()).isEqualTo(2);
        assertThat(after.steps())
                .anySatisfy(s -> {
                    assertThat(s.lessonKey()).isEqualTo(FIRST);
                    assertThat(s.done()).isTrue();
                });
    }

    @Test
    void passingTheN5PlacementTest_movesTheLearnerToN4_notBackToKana() {
        String token = register();

        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 79))
                .exchange()
                .expectStatus()
                .isOk();
        assertThat(today(token).courseKey()).isEqualTo("ja.course.kana");

        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90))
                .exchange()
                .expectStatus()
                .isOk();
        assertThat(today(token).courseKey()).isEqualTo("ja.course.n4");
    }

    @Test
    void passingTheKanaPlacementTest_movesTheLearnerToN5_andShowsKanaCanDo() {
        String token = register();

        client().get()
                .uri("/api/v1/learning/courses/ja.course.kana/test")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.lessons.length()")
                .isEqualTo(12);
        client().post()
                .uri("/api/v1/learning/courses/ja.course.kana/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 90, "durationSeconds", 300))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.passed")
                .isEqualTo(true);

        assertThat(today(token).courseKey()).isEqualTo("ja.course.n5");
        ProgressResponse progress =
                client().get()
                        .uri("/api/v1/learning/progress")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(ProgressResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(progress.canDo()).extracting(c -> c.unitKey()).contains("ja.kana.u01");
        assertThat(progress.lastWeek().getLast().minutes()).isEqualTo(5);
        assertThat(progress.streak().current()).isEqualTo(1);
    }
}
