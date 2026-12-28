package com.learnflow.backend.feedback;

import com.learnflow.backend.feedback.domain.Feedback;
import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    long countByUserIdAndCreatedAtAfter(Long userId, Instant since);
}
