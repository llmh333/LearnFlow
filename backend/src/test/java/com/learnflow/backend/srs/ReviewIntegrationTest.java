package com.learnflow.backend.srs;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.client.RestTestClient;

class ReviewIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "review-" + System.nanoTime() + "@example.com",
                                "password123",
                                "password123",
                                "Reviewer",
                                "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private DueCardsResponse due(String token) {
        return client().get()
                .uri("/api/v1/reviews/due?limit=3")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(DueCardsResponse.class)
                .returnResult()
                .getResponseBody();
    }

    private String userWithFirstKanaLessonDone() {
        String token = register();
        client().post()
                .uri("/api/v1/learning/lessons/ja.kana.u01.l01/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 100))
                .exchange()
                .expectStatus()
                .isOk();
        return token;
    }

    @Test
    void due_withoutToken_is401() {
        client().get().uri("/api/v1/reviews/due").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void newUser_hasNothingDue() {
        assertThat(due(register()).totalDue()).isZero();
    }

    @Test
    void completedLesson_cardsAreDueAsRecognitionQuestions() {
        DueCardsResponse due = due(userWithFirstKanaLessonDone());

        assertThat(due.totalDue()).isEqualTo(5);
        assertThat(due.cards()).hasSize(3);
        ReviewCardResponse first = due.cards().getFirst();
        assertThat(first.questionType()).isEqualTo(QuestionType.KANA_TO_ROMAJI);
        assertThat(first.options()).hasSize(4).contains(first.kana().romaji());
    }

    @Test
    void correctAnswer_movesTheCardOutOfToday() {
        String token = userWithFirstKanaLessonDone();
        Long cardId = due(token).cards().getFirst().cardId();

        ReviewResultResponse result =
                client().post()
                        .uri("/api/v1/reviews/" + cardId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .body(
                                Map.of(
                                        "questionType",
                                        "KANA_TO_ROMAJI",
                                        "correct",
                                        true,
                                        "responseMs",
                                        1500))
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(ReviewResultResponse.class)
                        .returnResult()
                        .getResponseBody();

        assertThat(result.rating()).isEqualTo(Rating.GOOD);
        assertThat(result.state()).isEqualTo(CardState.REVIEW);
        assertThat(result.dueAt()).isAfter(Instant.now());
        assertThat(due(token).totalDue()).isEqualTo(4);
    }

    @Test
    void reviewingAnotherUsersCard_is404() {
        String owner = userWithFirstKanaLessonDone();
        Long cardId = due(owner).cards().getFirst().cardId();

        client().post()
                .uri("/api/v1/reviews/" + cardId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + register())
                .body(Map.of("questionType", "KANA_TO_ROMAJI", "correct", true))
                .exchange()
                .expectStatus()
                .isNotFound();
    }

    @Test
    void missingQuestionType_is400_andSelfGradedWithoutRating_is400() {
        String token = userWithFirstKanaLessonDone();
        Long cardId = due(token).cards().getFirst().cardId();

        client().post()
                .uri("/api/v1/reviews/" + cardId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("correct", true))
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.questionType")
                .exists();
        client().post()
                .uri("/api/v1/reviews/" + cardId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("questionType", "WRITE_KANA"))
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.rating")
                .exists();
    }

    private String userWithFirstN5LessonDone() {
        String token = register();
        client().post()
                .uri("/api/v1/learning/lessons/ja.n5.u00.l01/complete")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 100))
                .exchange()
                .expectStatus()
                .isOk();
        return token;
    }

    @Test
    void completedN5Lesson_wordCardsAreDueAsMeaningQuestions() {
        DueCardsResponse due = due(userWithFirstN5LessonDone());

        assertThat(due.totalDue()).isEqualTo(8);
        ReviewCardResponse first = due.cards().getFirst();
        assertThat(first.questionType()).isEqualTo(QuestionType.WORD_TO_MEANING);
        assertThat(first.word()).isNotNull();
        assertThat(first.kana()).isNull();
        assertThat(first.answer()).isEqualTo(first.word().meaningsVi().getFirst());
        assertThat(first.options()).contains(first.answer()).doesNotHaveDuplicates();
    }

    @Test
    void addWord_createsOneCardAndRejectsUnknownWords() {
        String token = register();
        Long wordId =
                client().get()
                        .uri("/api/v1/learning/lessons/ja.n5.u00.l01")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(LessonResponse.class)
                        .returnResult()
                        .getResponseBody()
                        .words()
                        .getFirst()
                        .id();

        client().post()
                .uri("/api/v1/reviews/words/" + wordId)
                .exchange()
                .expectStatus()
                .isUnauthorized();
        client().post()
                .uri("/api/v1/reviews/words/" + wordId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isCreated();
        client().post()
                .uri("/api/v1/reviews/words/" + wordId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk();
        client().post()
                .uri("/api/v1/reviews/words/999999999")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isNotFound();
        assertThat(due(token).totalDue()).isEqualTo(1);
    }
}
