package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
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

        client().get()
                .uri(COURSE + "/units/ja.kana.u01/test")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.kana.length()")
                .isEqualTo(46)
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
}
