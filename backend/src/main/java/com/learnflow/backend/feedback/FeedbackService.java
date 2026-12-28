package com.learnflow.backend.feedback;

import com.learnflow.backend.common.error.TooManyRequestsException;
import com.learnflow.backend.feedback.domain.Feedback;
import com.learnflow.backend.feedback.dto.request.CreateFeedbackRequest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FeedbackService {

    /** Enough for someone going through a lesson with a red pen, too few to flood the table. */
    static final int MAX_PER_DAY = 20;

    private final FeedbackRepository feedbackRepository;
    private final Clock clock;

    public FeedbackService(FeedbackRepository feedbackRepository, Clock clock) {
        this.feedbackRepository = feedbackRepository;
        this.clock = clock;
    }

    @Transactional
    public void create(Long userId, CreateFeedbackRequest request) {
        Instant now = Instant.now(clock);
        if (feedbackRepository.countByUserIdAndCreatedAtAfter(userId, now.minus(Duration.ofDays(1)))
                >= MAX_PER_DAY) {
            throw new TooManyRequestsException(
                    "At most " + MAX_PER_DAY + " feedback messages per day");
        }
        feedbackRepository.save(
                new Feedback(
                        userId,
                        request.category(),
                        request.message().strip(),
                        request.page(),
                        now));
    }
}
