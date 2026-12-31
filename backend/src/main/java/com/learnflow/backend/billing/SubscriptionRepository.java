package com.learnflow.backend.billing;

import com.learnflow.backend.billing.domain.Subscription;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    /** The last period not over yet. Periods leave no gap, so having one means being Pro now. */
    Optional<Subscription> findFirstByUserIdAndEndsAtAfterOrderByEndsAtDesc(
            Long userId, Instant now);
}
