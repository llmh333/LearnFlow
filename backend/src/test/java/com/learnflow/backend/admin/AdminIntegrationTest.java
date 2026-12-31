package com.learnflow.backend.admin;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.LoginRequest;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

class AdminIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN = "/api/v1/admin";
    private static final String PASSWORD = "password123";

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private final String run = "adm" + System.nanoTime();
    private final String learnerEmail = "learner-" + run + "@example.com";
    private AuthResponse admin;
    private AuthResponse learner;

    @BeforeEach
    void accounts() {
        admin = register("owner-" + run + "@example.com");
        learner = register(learnerEmail);
        jdbc.update("UPDATE app_user SET admin = TRUE WHERE id = ?", admin.user().id());
    }

    private AuthResponse register(String email) {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                email, PASSWORD, PASSWORD, "Người học", "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody();
    }

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private RestTestClient.ResponseSpec send(
            AuthResponse as, HttpMethod method, String uri, Object body) {
        RestTestClient.RequestBodySpec request =
                client().method(method)
                        .uri(uri)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + as.token());
        return (body == null ? request : request.body(body)).exchange();
    }

    private Map<String, Object> get(String uri) {
        return send(admin, HttpMethod.GET, uri, null)
                .expectStatus()
                .isOk()
                .expectBody(new ParameterizedTypeReference<Map<String, Object>>() {})
                .returnResult()
                .getResponseBody();
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> find(String query) {
        return (List<Map<String, Object>>)
                get(ADMIN + "/users?query=" + query + "&filter=ALL").get("content");
    }

    private void act(HttpMethod method, String path, Object body, int status) {
        send(admin, method, ADMIN + "/users/" + path, body).expectStatus().isEqualTo(status);
    }

    private void login(int status) {
        client().post()
                .uri("/api/v1/auth/login")
                .body(new LoginRequest(learnerEmail, PASSWORD))
                .exchange()
                .expectStatus()
                .isEqualTo(status);
    }

    @Test
    void onlyAdminsGetIn() {
        Long id = learner.user().id();
        client().get().uri(ADMIN + "/stats").exchange().expectStatus().isUnauthorized();
        send(learner, HttpMethod.GET, ADMIN + "/stats", null).expectStatus().isForbidden();
        send(learner, HttpMethod.GET, ADMIN + "/users", null).expectStatus().isForbidden();
        send(learner, HttpMethod.POST, ADMIN + "/users/" + id + "/lock", null)
                .expectStatus()
                .isForbidden();
        send(learner, HttpMethod.POST, ADMIN + "/users/" + id + "/unlock", null)
                .expectStatus()
                .isForbidden();
        send(learner, HttpMethod.DELETE, ADMIN + "/users/" + id, null).expectStatus().isForbidden();
        send(
                        learner,
                        HttpMethod.POST,
                        ADMIN + "/users/" + id + "/pro",
                        Map.of("months", 1, "amountVnd", 0, "reference", "self-" + run))
                .expectStatus()
                .isForbidden();
    }

    @Test
    void aLockedAccountIsOutAtOnce_untilUnlocked() {
        String id = learner.user().id().toString();
        send(learner, HttpMethod.GET, "/api/v1/auth/me", null).expectStatus().isOk();

        act(HttpMethod.POST, id + "/lock", null, 204);
        send(learner, HttpMethod.GET, "/api/v1/auth/me", null).expectStatus().isUnauthorized();
        login(403);
        assertThat(
                        jdbc.queryForObject(
                                "SELECT count(*) FROM refresh_token WHERE user_id = ? AND"
                                        + " revoked_at IS NULL",
                                Integer.class,
                                learner.user().id()))
                .isZero();
        assertThat(get(ADMIN + "/users?filter=LOCKED&query=" + run).get("totalElements"))
                .isEqualTo(1);

        act(HttpMethod.POST, id + "/unlock", null, 204);
        login(200);
    }

    @Test
    void grantingPro_showsInTheListAndTheRevenue_andOutlivesTheAccount() {
        String id = learner.user().id().toString();
        long before = revenue();
        assertThat(get(ADMIN + "/users?filter=PRO&query=" + run).get("totalElements")).isEqualTo(0);

        Map<String, Object> payment =
                Map.of("months", 2, "amountVnd", 118_000, "reference", " FT-" + run + " ");
        act(HttpMethod.POST, id + "/pro", payment, 204);
        act(HttpMethod.POST, id + "/pro", payment, 409);

        assertThat(get(ADMIN + "/users?filter=PRO&query=" + run).get("totalElements")).isEqualTo(1);
        assertThat(find(run).getFirst())
                .containsEntry("email", learnerEmail)
                .containsEntry("paidVnd", 118_000)
                .containsEntry("languageCode", "ja");
        assertThat(revenue()).isEqualTo(before + 118_000);

        act(HttpMethod.DELETE, id, null, 204);
        act(HttpMethod.DELETE, id, null, 404);
        send(learner, HttpMethod.GET, "/api/v1/auth/me", null).expectStatus().isUnauthorized();
        login(401);
        assertThat(revenue()).isEqualTo(before + 118_000);
        assertThat((List<?>) get(ADMIN + "/stats").get("payments"))
                .anySatisfy(row ->
                        assertThat((Map<?, ?>) row)
                                .hasFieldOrPropertyWithValue("reference", "FT-" + run)
                                .hasFieldOrPropertyWithValue("email", null));
    }

    private long revenue() {
        return ((Number) ((Map<?, ?>) get(ADMIN + "/stats").get("totals")).get("revenueVnd"))
                .longValue();
    }

    @Test
    void invalidGrantsAndUnknownAccountsAreRefused() {
        send(
                        admin,
                        HttpMethod.POST,
                        ADMIN + "/users/" + learner.user().id() + "/pro",
                        Map.of("months", 0, "amountVnd", -1, "reference", " "))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.months")
                .exists()
                .jsonPath("$.errors.amountVnd")
                .exists()
                .jsonPath("$.errors.reference")
                .exists();
        act(
                HttpMethod.POST,
                "999999999/pro",
                Map.of("months", 1, "amountVnd", 0, "reference", "nobody-" + run),
                404);
        act(HttpMethod.POST, "999999999/lock", null, 404);
    }

    @Test
    void anAdminAccountCannotBeLockedOrDeleted() {
        act(HttpMethod.POST, admin.user().id() + "/lock", null, 409);
        act(HttpMethod.DELETE, admin.user().id().toString(), null, 409);
    }

    @Test
    void searchMatchesPlainText_andPagesNewestFirst() {
        assertThat(find("OWNER-" + run)).hasSize(1);
        // A LIKE pattern would match everyone.
        assertThat(find("_" + run)).isEmpty();
        assertThat(get(ADMIN + "/users?size=1&query=" + run))
                .containsEntry("totalElements", 2)
                .containsEntry("totalPages", 2);
        assertThat(find(run))
                .extracting(row -> row.get("email"))
                .containsExactly(learnerEmail, "owner-" + run + "@example.com");
    }

    @Test
    @SuppressWarnings("unchecked")
    void statsCountSignUpsStudyAndAi() {
        Long id = learner.user().id();
        Map<String, Object> before = get(ADMIN + "/stats");
        String today = "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";
        for (int i = 0; i < 2; i++) {
            jdbc.update(
                    "INSERT INTO activity_log (user_id, occurred_at, local_date, activity_type,"
                            + " lesson_id, duration_seconds) SELECT ?, now(), "
                            + today
                            + ", 'LESSON', min(id), 60 FROM lesson",
                    id);
        }
        jdbc.update(
                "INSERT INTO ai_usage (user_id, local_date, feature, call_count) VALUES (?, "
                        + today
                        + ", 'EXAMPLES', 3)",
                id);
        Map<String, Object> after = get(ADMIN + "/stats");

        // Two lessons in a day are one active learner.
        assertThat(total(after, "activeToday") - total(before, "activeToday")).isEqualTo(1);
        assertThat(total(after, "activeLast30Days")).isGreaterThanOrEqualTo(1);
        assertThat(total(after, "newLast7Days")).isGreaterThanOrEqualTo(2);
        List<Map<String, Object>> days = (List<Map<String, Object>>) after.get("days");
        assertThat(days).hasSize(30);
        int aiBefore =
                (int) ((List<Map<String, Object>>) before.get("days")).getLast().get("aiCalls");
        assertThat((int) days.getLast().get("aiCalls") - aiBefore).isEqualTo(3);
        assertThat((int) days.getLast().get("signUps")).isGreaterThanOrEqualTo(2);
        // The learner seen last comes first, with one entry per day.
        assertThat((List<Map<String, Object>>) after.get("learners"))
                .filteredOn(row -> row.get("id").equals(id.intValue()))
                .singleElement()
                .satisfies(row ->
                        assertThat(row.get("studiedOn"))
                                .isEqualTo(List.of(days.getLast().get("date"))));
        assertThat((List<?>) after.get("months")).hasSize(12);
        assertThat((List<?>) after.get("retention")).hasSize(3);
        assertThat((List<?>) after.get("languages")).isNotEmpty();
    }

    @SuppressWarnings("unchecked")
    private static int total(Map<String, Object> stats, String name) {
        return (int) ((Map<String, Object>) stats.get("totals")).get(name);
    }
}
