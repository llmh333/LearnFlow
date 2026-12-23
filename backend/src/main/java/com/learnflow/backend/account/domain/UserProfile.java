package com.learnflow.backend.account.domain;

import com.learnflow.backend.language.domain.Language;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 1–1 with {@code app_user}; keyed by the user id, so no join is needed to find it. */
@Entity
@Table(name = "user_profile")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private String timezone;

    @Enumerated(EnumType.STRING)
    private LearningGoal goal;

    @Column(name = "daily_minutes", nullable = false)
    private Short dailyMinutes;

    @Column(name = "daily_new_items", nullable = false)
    private Short dailyNewItems;

    @Column(name = "onboarded_at")
    private Instant onboardedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Opt-in daily email for a learner who has not studied yet today (R7). */
    @Column(name = "reminder_enabled", nullable = false)
    private boolean reminderEnabled;

    /** The learner's local hour the reminder is due, 0–23. */
    @Column(name = "reminder_hour", nullable = false)
    private short reminderHour = 20;

    /** Local date of the last reminder, so one day never gets two. */
    @Column(name = "reminder_sent_on")
    private LocalDate reminderSentOn;

    /** The language every learning page is scoped to (D70). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "study_language_id", nullable = false)
    private Language studyLanguage;

    public UserProfile(
            Long userId,
            String timezone,
            short dailyMinutes,
            short dailyNewItems,
            Language studyLanguage,
            Instant now) {
        this.userId = userId;
        this.timezone = timezone;
        this.dailyMinutes = dailyMinutes;
        this.dailyNewItems = dailyNewItems;
        this.studyLanguage = studyLanguage;
        this.updatedAt = now;
    }
}
