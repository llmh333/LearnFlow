package com.learnflow.backend.billing.domain;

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

/** One Pro period and what was paid for it. */
@Entity
@Table(name = "subscription")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Subscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Null once the account is deleted: the payment stays for the books. */
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false)
    private String reference;

    @Column(name = "amount_vnd", nullable = false)
    private int amountVnd;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Subscription(
            Long userId,
            Instant startsAt,
            Instant endsAt,
            String reference,
            int amountVnd,
            Instant createdAt) {
        this.userId = userId;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
        this.reference = reference;
        this.amountVnd = amountVnd;
        this.createdAt = createdAt;
    }
}
