package com.learnflow.backend.curriculum;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.client.RestTestClient;

class CurriculumIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    @Autowired private ContentImporter importer;
    @Autowired private WordRepository wordRepository;
    @Autowired private KanaRepository kanaRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private PassageRepository passageRepository;
    @Autowired private ProficiencyLevelRepository levelRepository;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    /**
     * LanguageRules (validation) and the proficiency_level seed (V25) must list the same levels.
     */
    @Test
    void languageRuleLevels_matchTheSeededLevels() {
        for (var rules : com.learnflow.backend.curriculum.engine.LanguageRules.ALL.values()) {
            assertThat(levelRepository.findByLanguage_CodeOrderByRankAsc(rules.code()))
                    .extracting(com.learnflow.backend.curriculum.domain.ProficiencyLevel::getCode)
                    .containsExactlyElementsOf(rules.levels());
        }
    }

    @Test
    void importIsIdempotent() {
        long words = wordRepository.count();
        long kana = kanaRepository.count();
        long lessons = lessonRepository.count();
        long passages = passageRepository.count();
        assertThat(words).isPositive();
        assertThat(kana).isEqualTo(208);
        // Tests import drafts too, so the passages of N5 units 1–10 (22) and 11–19 (58, one per
        // lesson), of English A1 units 1–10 (45, one per lesson), A2 units 1–10 (53) and of Chinese
        // HSK 1 units 1–5 (14) and 7–12 (18) and of N4 (80, one per lesson) are in (D44), and four
        // in the
        // closing assessment of each of these five courses (D123).
        assertThat(passages).isEqualTo(310);

        importer.importAll();

        assertThat(wordRepository.count()).isEqualTo(words);
        assertThat(kanaRepository.count()).isEqualTo(kana);
        assertThat(lessonRepository.count()).isEqualTo(lessons);
        assertThat(passageRepository.count()).isEqualTo(passages);
    }

    @Test
    void courses_withoutToken_returns401() {
        client().get().uri("/api/v1/curriculum/courses").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void courses_returnsImportedTreeInOrder() {
        RegisterRequest register =
                new RegisterRequest(
                        "cur-" + System.nanoTime() + "@example.com",
                        "password123",
                        "password123",
                        "Tester",
                        "Asia/Ho_Chi_Minh");
        AuthResponse auth =
                client().post()
                        .uri("/api/v1/auth/register")
                        .body(register)
                        .exchange()
                        .expectStatus()
                        .is2xxSuccessful()
                        .expectBody(AuthResponse.class)
                        .returnResult()
                        .getResponseBody();

        List<CourseResponse> courses =
                client().get()
                        .uri("/api/v1/curriculum/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + auth.token())
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(new ParameterizedTypeReference<List<CourseResponse>>() {})
                        .returnResult()
                        .getResponseBody();

        assertThat(courses)
                .extracting(CourseResponse::key)
                .startsWith("ja.course.kana", "ja.course.n5");
        CourseResponse n5 = courses.get(1);
        assertThat(n5.units())
                .extracting(CourseResponse.UnitResponse::key)
                .startsWith("ja.n5.u00", "ja.n5.u01");
        assertThat(n5.units().getFirst().lessons())
                .extracting(CourseResponse.LessonSummaryResponse::position)
                .containsExactly(1, 2, 3);
        assertThat(n5.units().getFirst().lessons().getFirst().itemCount()).isEqualTo(8);
        assertThat(n5.units().getFirst().canDo()).isNotEmpty();
    }

    @Test
    void sourcesEndpoint_isNoLongerPublic() {
        // D43: the data sources page was removed, so its public endpoint went with it.
        client().get().uri("/api/v1/curriculum/sources").exchange().expectStatus().isUnauthorized();
    }
}
