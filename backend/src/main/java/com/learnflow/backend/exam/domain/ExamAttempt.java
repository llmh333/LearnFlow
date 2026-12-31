package com.learnflow.backend.exam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A finished mock exam (D127). */
@Entity
@Table(name = "exam_attempt")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExamAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "exam_key", nullable = false)
    private String examKey;

    /** Option numbers in question order; 0 for a question left blank. */
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(nullable = false, columnDefinition = "integer[]")
    private List<Integer> answers;

    @Column(name = "language_score", nullable = false)
    private int languageScore;

    /** Null when the learner left the listening part out. */
    @Column(name = "listening_score")
    private Integer listeningScore;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(name = "finished_at", nullable = false)
    private Instant finishedAt;

    public ExamAttempt(
            Long userId,
            String examKey,
            List<Integer> answers,
            int languageScore,
            Integer listeningScore,
            int durationSeconds,
            Instant finishedAt) {
        this.userId = userId;
        this.examKey = examKey;
        this.answers = answers;
        this.languageScore = languageScore;
        this.listeningScore = listeningScore;
        this.durationSeconds = durationSeconds;
        this.finishedAt = finishedAt;
    }
}
