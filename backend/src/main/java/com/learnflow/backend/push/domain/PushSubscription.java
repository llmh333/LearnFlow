package com.learnflow.backend.push.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One browser that shows this learner's reminders. */
@Entity
@Table(name = "push_subscription")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PushSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String endpoint;

    @Column(nullable = false)
    private String p256dh;

    @Column(nullable = false)
    private String auth;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public PushSubscription(
            Long userId, String endpoint, String p256dh, String auth, Instant createdAt) {
        this.endpoint = endpoint;
        assign(userId, p256dh, auth, createdAt);
    }

    /** The same browser subscribed again, perhaps with new keys or from another account. */
    public void assign(Long userId, String p256dh, String auth, Instant now) {
        this.userId = userId;
        this.p256dh = p256dh;
        this.auth = auth;
        this.createdAt = now;
    }
}
