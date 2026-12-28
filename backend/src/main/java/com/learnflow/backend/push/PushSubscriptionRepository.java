package com.learnflow.backend.push;

import com.learnflow.backend.push.domain.PushSubscription;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, Long> {

    Optional<PushSubscription> findByEndpoint(String endpoint);

    List<PushSubscription> findByUserIdOrderByCreatedAtAsc(Long userId);

    void deleteByUserIdAndEndpoint(Long userId, String endpoint);

    @Query("select distinct s.userId from PushSubscription s")
    Set<Long> findSubscribedUserIds();
}
