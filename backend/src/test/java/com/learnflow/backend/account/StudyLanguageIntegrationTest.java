package com.learnflow.backend.account;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

/** The language a learner studies scopes every learning page (D70). */
class StudyLanguageIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register(String email) {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                email, "password123", "password123", "Tester", "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private RestTestClient.ResponseSpec patchLanguage(String token, String code) {
        return client().patch()
                .uri("/api/v1/account/profile")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("studyLanguage", code))
                .exchange();
    }

    private long totalDue(String token) {
        return client().get()
                .uri("/api/v1/reviews/due")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(DueCardsResponse.class)
                .returnResult()
                .getResponseBody()
                .totalDue();
    }

    private List<CourseResponse> courses(String token) {
        return client().get()
                .uri("/api/v1/curriculum/courses")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(new ParameterizedTypeReference<List<CourseResponse>>() {})
                .returnResult()
                .getResponseBody();
    }

    @Test
    void newLearner_studiesJapanese_andCannotPickADisabledOrUnknownLanguage() {
        String token = register("lang-a-" + System.nanoTime() + "@example.com");

        ProfileResponse profile =
                client().get()
                        .uri("/api/v1/account/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(ProfileResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(profile.studyLanguage()).isEqualTo("ja");

        // Chinese is seeded but not enabled until its course is reviewed (R9 step E).
        patchLanguage(token, "zh")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.studyLanguage")
                .exists();
        patchLanguage(token, "xx")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.studyLanguage")
                .exists();
    }

    /** The frontend compares with null, e.g. to send a new learner to the onboarding. */
    @Test
    void emptyFields_areSentAsNull_notLeftOut() {
        client().get()
                .uri("/api/v1/account/profile")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + register("lang-n-" + System.nanoTime() + "@example.com"))
                .exchange()
                .expectBody()
                .jsonPath("$.onboardedAt")
                .hasJsonPath();
    }

    @Test
    void cardsAndCourses_ofAnotherLanguage_areNotShown() {
        String email = "lang-b-" + System.nanoTime() + "@example.com";
        String token = register(email);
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
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isCreated();
        assertThat(totalDue(token)).isEqualTo(1);
        assertThat(courses(token)).isNotEmpty().allMatch(c -> c.language().equals("ja"));

        try {
            patchLanguage(token, "en").expectStatus().isOk();

            assertThat(totalDue(token)).isZero();
            assertThat(courses(token)).allMatch(c -> c.language().equals("en"));
        } finally {
            jdbc.update(
                    "update user_profile set study_language_id ="
                            + " (select id from language where code = 'ja')"
                            + " where user_id = (select id from app_user where email = ?)",
                    email);
        }
        assertThat(totalDue(token)).isEqualTo(1);
    }

    @Test
    void chineseLearner_seesOnlyChineseCourses_andJapaneseCardsStayHidden() {
        String email = "lang-c-" + System.nanoTime() + "@example.com";
        String token = register(email);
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
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isCreated();

        jdbc.update("update language set enabled = true where code = 'zh'");
        try {
            patchLanguage(token, "zh").expectStatus().isOk();

            assertThat(totalDue(token)).isZero();
            assertThat(courses(token)).isNotEmpty().allMatch(c -> c.language().equals("zh"));
        } finally {
            jdbc.update("update language set enabled = false where code = 'zh'");
            jdbc.update(
                    "update user_profile set study_language_id ="
                            + " (select id from language where code = 'ja')"
                            + " where user_id = (select id from app_user where email = ?)",
                    email);
        }
        assertThat(totalDue(token)).isEqualTo(1);
    }
}
