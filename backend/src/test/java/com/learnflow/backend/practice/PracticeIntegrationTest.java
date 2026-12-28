package com.learnflow.backend.practice;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.domain.PassageKind;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.practice.dto.response.DialogueResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse.SkillCardResponse;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Practice over the shipped content (drafts are imported in the test profile). */
class PracticeIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "practice-" + System.nanoTime() + "@example.com",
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

    private void testOut(String token, String courseKey) {
        client().post()
                .uri("/api/v1/learning/courses/" + courseKey + "/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 95))
                .exchange()
                .expectStatus()
                .isOk();
    }

    private <T> T get(String token, String uri, Class<T> type) {
        return client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(type)
                .returnResult()
                .getResponseBody();
    }

    private PracticeResponse session(String token, String query) {
        return get(token, "/api/v1/practice/" + query, PracticeResponse.class);
    }

    private RestTestClient.ResponseSpec finish(String token, Object body) {
        return client().post()
                .uri("/api/v1/practice/sessions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange();
    }

    private void expect400(String token, String uri, String field) {
        client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors." + field)
                .exists();
    }

    @Test
    void withoutToken_is401() {
        client().get().uri("/api/v1/practice").exchange().expectStatus().isUnauthorized();
        client().get().uri("/api/v1/practice/SPEAKING").exchange().expectStatus().isUnauthorized();
        client().get().uri("/api/v1/practice/dialogues").exchange().expectStatus().isUnauthorized();
        client().post()
                .uri("/api/v1/practice/sessions")
                .body(Map.of("attempts", List.of(Map.of("skill", "READING", "score", 50))))
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void badParameters_are400WithErrors() {
        String token = register();
        testOut(token, "ja.course.n5");

        expect400(token, "/api/v1/practice/SINGING", "skill");
        expect400(token, "/api/v1/practice/reading?size=7", "size");
        expect400(token, "/api/v1/practice/reading?size=ten", "size");
        expect400(token, "/api/v1/practice/reading?source=random", "source");
        expect400(token, "/api/v1/practice/reading?source=unit", "unit");
        expect400(token, "/api/v1/practice/reading?source=unit&unit=ja.n5.u99", "unit");
        finish(token, Map.of("attempts", List.of()))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.attempts")
                .exists();
        finish(
                        token,
                        Map.of(
                                "durationSeconds",
                                -1,
                                "attempts",
                                List.of(Map.of("skill", "READING", "score", 50))))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.durationSeconds")
                .exists();
    }

    @Test
    void newUser_hasNothingToPractise() {
        String token = register();

        PracticeOverviewResponse overview =
                get(token, "/api/v1/practice", PracticeOverviewResponse.class);
        assertThat(overview.skills()).noneMatch(SkillCardResponse::open);
        assertThat(overview.units()).isEmpty();
        assertThat(overview.dialogues()).isZero();
        assertThat(session(token, "SPEAKING").sentences()).isEmpty();
    }

    @Test
    void kanaLearner_practisesKana_butNotSpeaking() {
        String token = register();
        testOut(token, "ja.course.kana");

        PracticeOverviewResponse overview =
                get(token, "/api/v1/practice", PracticeOverviewResponse.class);
        assertThat(overview.skills())
                .extracting(SkillCardResponse::skill, SkillCardResponse::open)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple(Skill.SPEAKING, false),
                        org.assertj.core.groups.Tuple.tuple(Skill.LISTENING, true),
                        org.assertj.core.groups.Tuple.tuple(Skill.READING, true),
                        org.assertj.core.groups.Tuple.tuple(Skill.WRITING, true));
        assertThat(overview.units()).isNotEmpty();

        PracticeResponse listening = session(token, "listening?size=5");
        assertThat(listening.sentences()).isEmpty();
        assertThat(listening.kana()).hasSize(5);
        assertThat(session(token, "speaking").kana()).isEmpty();

        // A kana attempt is accepted and counts as practice today.
        finish(
                        token,
                        Map.of(
                                "durationSeconds",
                                120,
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "LISTENING",
                                                "kanaId",
                                                listening.kana().getFirst().id(),
                                                "score",
                                                100))))
                .expectStatus()
                .isNoContent();
        assertThat(session(token, "listening?size=5").kana())
                .extracting(k -> k.id())
                .doesNotContain(listening.kana().getFirst().id());
    }

    @Test
    void afterN5_practisesUnscoredFirst_andMistakesAgain() {
        String token = register();
        testOut(token, "ja.course.n5");

        PracticeResponse first = session(token, "SPEAKING");
        assertThat(first.sentences()).hasSize(10);
        assertThat(first.kana()).isEmpty();
        Long good = first.sentences().get(0).id();
        Long bad = first.sentences().get(1).id();
        finish(
                        token,
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "SPEAKING",
                                                "sentenceId",
                                                good,
                                                "score",
                                                100),
                                        Map.of(
                                                "skill",
                                                "SPEAKING",
                                                "sentenceId",
                                                bad,
                                                "score",
                                                30))))
                .expectStatus()
                .isNoContent();

        assertThat(session(token, "SPEAKING").sentences())
                .extracting(s -> s.id())
                .doesNotContain(good, bad);
        assertThat(session(token, "speaking?source=mistakes&size=20").sentences())
                .extracting(s -> s.id())
                .containsExactly(bad);
        assertThat(session(token, "listening?source=mistakes").sentences()).isEmpty();

        PracticeOverviewResponse overview =
                get(token, "/api/v1/practice", PracticeOverviewResponse.class);
        assertThat(overview.skills())
                .filteredOn(c -> c.skill() == Skill.SPEAKING)
                .singleElement()
                .satisfies(c -> {
                    assertThat(c.score()).isEqualTo(65);
                    assertThat(c.mistakes()).isEqualTo(1);
                });
        String unit = overview.units().getLast().key();
        assertThat(session(token, "writing?source=unit&size=5&unit=" + unit).sentences())
                .isNotEmpty();
    }

    @Test
    void practiceTime_countsTowardTodayAndTheStreak() {
        String token = register();
        testOut(token, "ja.course.n5");
        Long sentence = session(token, "reading").sentences().getFirst().id();
        TodayResponse before = get(token, "/api/v1/learning/today", TodayResponse.class);

        finish(
                        token,
                        Map.of(
                                "durationSeconds",
                                600,
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "READING",
                                                "sentenceId",
                                                sentence,
                                                "lessonKey",
                                                "ja.n5.u99.l99",
                                                "score",
                                                90))))
                .expectStatus()
                .isNoContent();

        TodayResponse after = get(token, "/api/v1/learning/today", TodayResponse.class);
        assertThat(after.minutesToday()).isEqualTo(before.minutesToday() + 10);
        assertThat(after.streak().studiedToday()).isTrue();
    }

    @Test
    void dialogues_ofDoneLessons_withTheBestSpokenScore() {
        String token = register();
        assertThat(dialogues(token)).isEmpty();
        testOut(token, "ja.course.n5");

        List<DialogueResponse> dialogues = dialogues(token);
        assertThat(dialogues).isNotEmpty();
        assertThat(dialogues)
                .allSatisfy(d -> {
                    assertThat(d.passage().kind()).isEqualTo(PassageKind.DIALOGUE);
                    assertThat(d.passage().lines()).isNotEmpty();
                    assertThat(d.bestScore()).isNull();
                });

        DialogueResponse first = dialogues.getFirst();
        Long line = first.passage().lines().getFirst().sentence().id();
        finish(
                        token,
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "SPEAKING",
                                                "sentenceId",
                                                line,
                                                "score",
                                                60),
                                        Map.of(
                                                "skill",
                                                "SPEAKING",
                                                "sentenceId",
                                                line,
                                                "score",
                                                84))))
                .expectStatus()
                .isNoContent();
        assertThat(dialogues(token).getFirst().bestScore()).isEqualTo(84);
    }

    private List<DialogueResponse> dialogues(String token) {
        return client().get()
                .uri("/api/v1/practice/dialogues")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(new ParameterizedTypeReference<List<DialogueResponse>>() {})
                .returnResult()
                .getResponseBody();
    }

    @Test
    void chineseLearner_practisesReadingWithChineseSentencesOnly() {
        String token = register();
        testOut(token, "zh.course.hsk1");
        jdbc.update("update language set enabled = true where code = 'zh'");
        try {
            client().patch()
                    .uri("/api/v1/account/profile")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .body(Map.of("studyLanguage", "zh"))
                    .exchange()
                    .expectStatus()
                    .isOk();

            PracticeResponse reading = session(token, "reading");

            assertThat(reading.sentences()).isNotEmpty();
            assertThat(reading.sentences()).allMatch(x -> x.key().startsWith("zh.sentence."));
        } finally {
            jdbc.update("update language set enabled = false where code = 'zh'");
        }
    }

    @Test
    void chineseLearner_todayPlansTheChineseCourse() {
        String token = register();
        jdbc.update("update language set enabled = true where code = 'zh'");
        try {
            client().patch()
                    .uri("/api/v1/account/profile")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .body(Map.of("studyLanguage", "zh"))
                    .exchange()
                    .expectStatus()
                    .isOk();

            TodayResponse today = get(token, "/api/v1/learning/today", TodayResponse.class);

            assertThat(today.courseKey()).isEqualTo("zh.course.hsk1");
            assertThat(today.steps())
                    .anyMatch(x -> x.lessonKey() != null && x.lessonKey().startsWith("zh.hsk1."));
        } finally {
            jdbc.update("update language set enabled = false where code = 'zh'");
        }
    }

    @Test
    void skillScores_areThoseOfTheStudyLanguage() {
        String token = register();
        testOut(token, "ja.course.n5");
        Long sentence = session(token, "reading").sentences().getFirst().id();
        finish(
                        token,
                        Map.of(
                                "durationSeconds",
                                60,
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "READING",
                                                "sentenceId",
                                                sentence,
                                                "score",
                                                90))))
                .expectStatus()
                .isNoContent();
        assertThat(readingScore(token)).isEqualTo(90);

        client().patch()
                .uri("/api/v1/account/profile")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("studyLanguage", "en"))
                .exchange()
                .expectStatus()
                .isOk();

        assertThat(readingScore(token)).isNull();
    }

    private Integer readingScore(String token) {
        return get(token, "/api/v1/practice", PracticeOverviewResponse.class).skills().stream()
                .filter(c -> c.skill() == Skill.READING)
                .findFirst()
                .orElseThrow()
                .score();
    }
}
