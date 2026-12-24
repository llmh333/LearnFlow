package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.dto.response.GrammarBookItemResponse;
import com.learnflow.backend.learning.dto.response.GrammarPointResponse;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

/** The grammar book (D64) and grammar review cards (D63) over the shipped content. */
class GrammarBookIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return register("grammar-" + System.nanoTime() + "@example.com");
    }

    private String register(String email) {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                email, "password123", "password123", "Learner", "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private RestTestClient.ResponseSpec get(String token, String uri) {
        return client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }

    private List<GrammarBookItemResponse> book(String token) {
        return get(token, "/api/v1/learning/grammar")
                .expectStatus()
                .isOk()
                .expectBody(new ParameterizedTypeReference<List<GrammarBookItemResponse>>() {})
                .returnResult()
                .getResponseBody();
    }

    @Test
    void withoutToken_is401() {
        client().get().uri("/api/v1/learning/grammar").exchange().expectStatus().isUnauthorized();
        client().get()
                .uri("/api/v1/learning/grammar/ja.grammar.n-mo")
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void unknownKey_is404() {
        get(register(), "/api/v1/learning/grammar/ja.grammar.nope").expectStatus().isNotFound();
    }

    @Test
    void newLearner_seesEveryPointNotStarted() {
        List<GrammarBookItemResponse> book = book(register());

        assertThat(book)
                .extracting(GrammarBookItemResponse::key)
                .startsWith("ja.grammar.n-wa-n-desu")
                .contains("ja.grammar.n-mo");
        assertThat(book).allMatch(g -> g.mastery() == Mastery.NOT_STARTED && g.openMistakes() == 0);
    }

    @Test
    void afterTestingOut_pointsAreKnown_andAskedAsGrammarQuestions() {
        String email = "grammar-" + System.nanoTime() + "@example.com";
        String token = register(email);
        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 95))
                .exchange()
                .expectStatus()
                .isOk();

        // Only N5 was tested out; points of later courses (N4) stay not started.
        assertThat(book(token))
                .filteredOn(g -> "N5".equals(g.level()))
                .noneMatch(g -> g.mastery() == Mastery.NOT_STARTED);
        GrammarPointResponse point =
                get(token, "/api/v1/learning/grammar/ja.grammar.n-mo")
                        .expectStatus()
                        .isOk()
                        .expectBody(GrammarPointResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(point.grammar().examples()).isNotEmpty();
        assertThat(point.lessons()).isNotEmpty();

        // Tested-out cards come back in a few days; bring the grammar ones forward.
        jdbc.update(
                "update srs_card set due_at = now() - interval '1 minute'"
                        + " where grammar_point_id is not null"
                        + " and user_id = (select id from app_user where email = ?)",
                email);
        DueCardsResponse due =
                get(token, "/api/v1/reviews/due?limit=100")
                        .expectStatus()
                        .isOk()
                        .expectBody(DueCardsResponse.class)
                        .returnResult()
                        .getResponseBody();
        List<ReviewCardResponse> grammar =
                due.cards().stream().filter(c -> c.grammar() != null).toList();
        assertThat(grammar)
                .hasSize((int) book(token).stream().filter(g -> "N5".equals(g.level())).count());
        assertThat(grammar)
                .allSatisfy(c -> {
                    assertThat(c.questionType())
                            .isIn(QuestionType.GRAMMAR_CLOZE, QuestionType.GRAMMAR_BUILD);
                    assertThat(c.sentence()).isNotNull();
                    if (c.questionType() == QuestionType.GRAMMAR_CLOZE) {
                        assertThat(c.cloze().before() + c.answer() + c.cloze().after())
                                .isEqualTo(c.sentence().text());
                        assertThat(c.options()).hasSize(4).contains(c.answer());
                    } else {
                        assertThat(c.answer()).isEqualTo(c.sentence().text());
                    }
                });
    }
}
