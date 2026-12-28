package com.learnflow.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.common.AbstractIntegrationTest;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/** Runs every query of scripts/metrics.sql, so a schema change cannot break it unnoticed. */
class MetricsScriptIntegrationTest extends AbstractIntegrationTest {

    @Autowired private JdbcTemplate jdbc;

    private static List<String> queries() throws IOException {
        String sql =
                Files.readAllLines(Path.of("..", "scripts", "metrics.sql")).stream()
                        .filter(line -> !line.startsWith("\\") && !line.strip().startsWith("--"))
                        .reduce("", (all, line) -> all + line + "\n");
        return Arrays.stream(sql.split(";"))
                .map(String::strip)
                .filter(q -> q.startsWith("SELECT") || q.startsWith("WITH"))
                .toList();
    }

    private void learner(int signedUpDaysAgo, int... studiedOnDay) {
        LocalDate signup = LocalDate.now().minusDays(signedUpDaysAgo);
        Long id =
                jdbc.queryForObject(
                        "INSERT INTO app_user (email, password_hash, display_name, created_at)"
                            + " VALUES (?, 'x', 'M', ?::timestamp AT TIME ZONE 'UTC') RETURNING id",
                        Long.class,
                        "metrics-" + System.nanoTime() + "@example.com",
                        signup + " 12:00");
        jdbc.update(
                "INSERT INTO user_profile (user_id, timezone, daily_minutes, daily_new_items,"
                    + " updated_at, study_language_id) SELECT ?, 'UTC', 10, 10, now(), l.id FROM"
                    + " language l WHERE l.code = 'ja'",
                id);
        for (int day : studiedOnDay) {
            jdbc.update(
                    "INSERT INTO activity_log (user_id, occurred_at, local_date, activity_type,"
                            + " duration_seconds) VALUES (?, now(), ?, 'LESSON', 60)",
                    id,
                    signup.plusDays(day));
        }
    }

    private Map<String, Object> day1() throws IOException {
        return jdbc.queryForList(queries().get(1)).stream()
                .filter(row -> "D1".equals(row.get("day")))
                .findFirst()
                .orElse(Map.of("learners", 0L, "came_back", 0L));
    }

    @Test
    @Transactional
    void everyQueryRuns_andDay1CountsOnlyLearnersWhoseDay1IsOver() throws IOException {
        assertThat(queries()).hasSize(7);
        Map<String, Object> before = day1();

        learner(10, 0, 1);
        learner(10, 0, 2);
        learner(0, 0);

        Map<String, Object> after = day1();
        assertThat((long) after.get("learners") - (long) before.get("learners")).isEqualTo(2);
        assertThat((long) after.get("came_back") - (long) before.get("came_back")).isEqualTo(1);
        for (String query : queries()) {
            jdbc.queryForList(query);
        }
    }
}
