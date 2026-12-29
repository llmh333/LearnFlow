package com.learnflow.backend.curriculum;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.dto.response.LevelCountResponse;
import com.learnflow.backend.curriculum.dto.response.LookupResponse;
import com.learnflow.backend.curriculum.dto.response.WordDetailResponse;
import com.learnflow.backend.curriculum.dto.response.WordSummaryResponse;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Dictionary search and level browsing over the shipped N5 draft content (test profile). */
class DictionaryIntegrationTest extends AbstractIntegrationTest {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record WordPage(List<WordSummaryResponse> content, long totalElements) {}

    @LocalServerPort private int port;

    private RestTestClient client;
    private String token;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        token =
                client.post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        "dict-" + System.nanoTime() + "@example.com",
                                        "password123",
                                        "password123",
                                        "Tester",
                                        "Asia/Ho_Chi_Minh"))
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(AuthResponse.class)
                        .returnResult()
                        .getResponseBody()
                        .token();
    }

    @Test
    void withoutToken_returns401() {
        client.get().uri("/api/v1/dictionary/words").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void search_byReading_putsTheExactMatchFirst() {
        WordPage page = search("q=がくせい");
        assertThat(page.content().getFirst().reading()).isEqualTo("がくせい");
    }

    @Test
    void search_byWrittenForm_andByVietnameseMeaning() {
        assertThat(search("q=学").content()).extracting(WordSummaryResponse::written).contains("学生");
        assertThat(search("q=sinh viên").content())
                .extracting(WordSummaryResponse::reading)
                .contains("がくせい");
    }

    @Test
    void search_treatsLikeWildcardsLiterally() {
        assertThat(search("q=%").totalElements()).isZero();
        assertThat(search("q=_").totalElements()).isZero();
    }

    @Test
    void levelFilter_matchesTheLevelCounts() {
        List<LevelCountResponse> levels =
                get("/api/v1/dictionary/levels?lang=ja")
                        .expectBody(new ParameterizedTypeReference<List<LevelCountResponse>>() {})
                        .returnResult()
                        .getResponseBody();

        assertThat(levels)
                .extracting(LevelCountResponse::level)
                .startsWith("N5", "N4", "N3", "N2", "N1");
        long n5 = levels.getFirst().wordCount();
        // The course words plus LearnFlow's own N5 list.
        assertThat(n5).isGreaterThan(700);
        // The N4 course words; LearnFlow picked them itself (D111, D120).
        assertThat(levels.get(1).wordCount()).isGreaterThan(600);
        assertThat(search("level=N4").totalElements()).isEqualTo(levels.get(1).wordCount());

        WordPage page = search("level=n5&size=50");
        assertThat(page.content()).hasSize(50);
        assertThat(page.totalElements()).isEqualTo(n5);
        assertThat(page.content()).allMatch(w -> "N5".equals(w.level()));
        assertThat(search("level=N1").totalElements()).isEqualTo(levels.get(4).wordCount());
    }

    @Test
    void unknownLevel_isAFieldError() {
        get("/api/v1/dictionary/words?lang=ja&level=N6")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.level")
                .exists();
    }

    @Test
    void missingOrUnknownLanguage_isAFieldError() {
        for (String uri :
                List.of(
                        "/api/v1/dictionary/words",
                        "/api/v1/dictionary/words?lang=xx",
                        "/api/v1/dictionary/levels")) {
            get(uri).expectStatus().isBadRequest().expectBody().jsonPath("$.errors.lang").exists();
        }
    }

    @Test
    void wordDetail_includesMeaningsWithoutSourceCredits_and404ForUnknownId() {
        Long id = search("q=がくせい").content().getFirst().id();

        WordDetailResponse word =
                get("/api/v1/dictionary/words/" + id)
                        .expectStatus()
                        .isOk()
                        .expectBody(WordDetailResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(word.written()).isEqualTo("学生");
        assertThat(word.meaningsVi()).contains("sinh viên");
        get("/api/v1/dictionary/words/" + id)
                .expectBody()
                .jsonPath("$.source")
                .doesNotExist()
                .jsonPath("$.examples[*].sourceAuthor")
                .doesNotExist();

        get("/api/v1/dictionary/words/999999999").expectStatus().isNotFound();
    }

    @Test
    void lookup_findsTheWordUnderTheTappedCharacter() {
        LookupResponse hit =
                get("/api/v1/dictionary/lookup?lang=ja&text=私は学生です。&offset=3")
                        .expectStatus()
                        .isOk()
                        .expectBody(LookupResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(hit.start()).isEqualTo(2);
        assertThat(hit.end()).isEqualTo(4);
        assertThat(hit.word().reading()).isEqualTo("がくせい");

        LookupResponse miss =
                get("/api/v1/dictionary/lookup?lang=ja&text=私は学生です。&offset=6")
                        .expectStatus()
                        .isOk()
                        .expectBody(LookupResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(miss.word()).isNull();
        assertThat(miss.end() - miss.start()).isEqualTo(1);
    }

    @Test
    void lookup_offsetOutsideTheText_isAFieldError() {
        get("/api/v1/dictionary/lookup?lang=ja&text=私&offset=1")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.offset")
                .exists();
        client.get()
                .uri("/api/v1/dictionary/lookup?lang=ja&text=私&offset=0")
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    private WordPage search(String query) {
        return get("/api/v1/dictionary/words?lang=ja&" + query)
                .expectStatus()
                .isOk()
                .expectBody(WordPage.class)
                .returnResult()
                .getResponseBody();
    }

    private RestTestClient.ResponseSpec get(String uri) {
        return client.get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }
}
