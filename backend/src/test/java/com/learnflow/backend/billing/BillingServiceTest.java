package com.learnflow.backend.billing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.learnflow.backend.billing.BillingProperties.CourseLimits;
import com.learnflow.backend.billing.BillingService.CourseLimit;
import com.learnflow.backend.billing.domain.Subscription;
import com.learnflow.backend.billing.dto.response.PlanResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class BillingServiceTest {

    private static final Instant NOW = Instant.parse("2027-02-01T00:00:00Z");
    private static final Long LEARNER = 1L;
    private static final Long TESTER = 2L;

    private final SubscriptionRepository repository = mock(SubscriptionRepository.class);

    private BillingService service(Instant startsAt) {
        return new BillingService(
                repository,
                new BillingProperties(
                        startsAt, List.of(TESTER), 30, 200, Map.of("paid", new CourseLimits(2, 9))),
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void paidUntil(Instant end) {
        Subscription subscription = mock(Subscription.class);
        when(subscription.getEndsAt()).thenReturn(end);
        when(repository.findFirstByUserIdAndEndsAtAfterOrderByEndsAtDesc(eq(LEARNER), any()))
                .thenReturn(Optional.of(subscription));
    }

    @Test
    void beforeTheSale_onlyTestAccountsAreLimited() {
        for (Instant startsAt : new Instant[] {null, NOW.plusSeconds(1)}) {
            BillingService service = service(startsAt);

            assertThat(service.plan(LEARNER)).isEqualTo(new PlanResponse(false, null));
            assertThat(service.courseLimit(LEARNER, "paid")).isEmpty();
            assertThat(service.weeklyAiLimit(LEARNER)).isEmpty();
            assertThat(service.courseLimit(TESTER, "paid"))
                    .contains(new CourseLimit(2, 9, startsAt));
            assertThat(service.weeklyAiLimit(TESTER)).contains(30);
        }
    }

    @Test
    void onceTheSaleIsOpen_aFreeLearnerIsLimitedInListedCoursesOnly() {
        BillingService service = service(NOW);

        assertThat(service.courseLimit(LEARNER, "paid")).contains(new CourseLimit(2, 9, NOW));
        assertThat(service.courseLimit(LEARNER, "free")).isEmpty();
        assertThat(service.weeklyAiLimit(LEARNER)).contains(30);
    }

    @Test
    void pro_opensEveryCourseAndMoreAi() {
        Instant end = NOW.plusSeconds(60);
        paidUntil(end);
        BillingService service = service(NOW);

        assertThat(service.plan(LEARNER)).isEqualTo(new PlanResponse(true, end));
        assertThat(service.courseLimit(LEARNER, "paid")).isEmpty();
        assertThat(service.weeklyAiLimit(LEARNER)).contains(200);
    }
}
