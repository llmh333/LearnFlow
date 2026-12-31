package com.learnflow.backend.billing;

import com.learnflow.backend.billing.BillingProperties.CourseLimits;
import com.learnflow.backend.billing.domain.Subscription;
import com.learnflow.backend.billing.dto.response.PlanResponse;
import com.learnflow.backend.common.error.ConflictException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The one place that knows what a learner's plan allows (D125). */
@Service
@Transactional(readOnly = true)
public class BillingService {

    /** The business's calendar: Pro months and revenue are counted in it. */
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final SubscriptionRepository subscriptionRepository;
    private final BillingProperties properties;
    private final Clock clock;

    public BillingService(
            SubscriptionRepository subscriptionRepository,
            BillingProperties properties,
            Clock clock) {
        this.subscriptionRepository = subscriptionRepository;
        this.properties = properties;
        this.clock = clock;
    }

    public PlanResponse plan(Long userId) {
        Instant now = Instant.now(clock);
        boolean open = properties.startsAt() != null && !now.isBefore(properties.startsAt());
        return new PlanResponse(
                open || properties.testUserIds().contains(userId),
                subscriptionRepository
                        .findFirstByUserIdAndEndsAtAfterOrderByEndsAtDesc(userId, now)
                        .map(Subscription::getEndsAt)
                        .orElse(null));
    }

    /**
     * Adds Pro months for a payment taken by hand. A renewal starts when the current period ends.
     *
     * <p>shortcut: a period that ends at a shorter month end keeps that day (31/01, 28/02, 28/03);
     * add the lost days by hand if a learner asks.
     *
     * @param reference the bank transfer; it works only once
     */
    @Transactional
    public void grantPro(Long userId, int months, int amountVnd, String reference) {
        Instant now = Instant.now(clock);
        Instant startsAt = Optional.ofNullable(plan(userId).proUntil()).orElse(now);
        Instant endsAt = startsAt.atZone(ZONE).plusMonths(months).toInstant();
        try {
            subscriptionRepository.saveAndFlush(
                    new Subscription(userId, startsAt, endsAt, reference, amountVnd, now));
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("Payment already used: " + reference);
        }
    }

    /**
     * What a free learner may study of a course.
     *
     * @param freeUnits how many units, from the first, are free
     * @param keepFreeLessons lessons done before {@code saleStart} that keep the course free
     * @param saleStart null for a test account while the sale is not open: nothing is kept
     */
    public record CourseLimit(int freeUnits, int keepFreeLessons, Instant saleStart) {}

    /** Empty when the learner may study the whole course. */
    public Optional<CourseLimit> courseLimit(Long userId, String courseKey) {
        CourseLimits limits = properties.courses().get(courseKey);
        if (limits == null) {
            return Optional.empty();
        }
        PlanResponse plan = plan(userId);
        return plan.limited() && plan.proUntil() == null
                ? Optional.of(
                        new CourseLimit(
                                limits.freeUnits(),
                                limits.keepFreeLessons(),
                                properties.startsAt()))
                : Optional.empty();
    }

    /** AI requests per 7 days; empty while plans do not apply, and the daily limit does. */
    public Optional<Integer> weeklyAiLimit(Long userId) {
        PlanResponse plan = plan(userId);
        if (!plan.limited()) {
            return Optional.empty();
        }
        return Optional.of(
                plan.proUntil() == null ? properties.freeWeeklyAi() : properties.proWeeklyAi());
    }
}
