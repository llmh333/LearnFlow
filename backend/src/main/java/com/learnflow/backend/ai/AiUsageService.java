package com.learnflow.backend.ai;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.ai.domain.AiFeature;
import com.learnflow.backend.ai.domain.AiUsageWeek;
import com.learnflow.backend.ai.dto.response.AiUsageResponse;
import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.common.error.TooManyRequestsException;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * AI quota per user: by local day (D7, D8), or by the learner's own 7 days once plans apply to them
 * (D99). Only calls that gave a valid answer count (D97), so a failure on our side never costs the
 * learner a request.
 */
@Service
public class AiUsageService {

    private final AiUsageRepository usageRepository;
    private final AiUsageWeekRepository weekRepository;
    private final AccountService accountService;
    private final BillingService billingService;
    private final AIProperties properties;
    private final Clock clock;

    // shortcut: calls in progress are known to this instance only; move them to the DB to run two.
    private final Map<Long, Integer> runningCalls = new ConcurrentHashMap<>();

    public AiUsageService(
            AiUsageRepository usageRepository,
            AiUsageWeekRepository weekRepository,
            AccountService accountService,
            BillingService billingService,
            AIProperties properties,
            Clock clock) {
        this.usageRepository = usageRepository;
        this.weekRepository = weekRepository;
        this.accountService = accountService;
        this.billingService = billingService;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AiUsageResponse current(Long userId) {
        Integer weeklyLimit = billingService.weeklyAiLimit(userId).orElse(null);
        if (weeklyLimit == null) {
            return new AiUsageResponse(
                    usageRepository.totalCalls(userId, accountService.today(userId)),
                    properties.dailyQuota(),
                    false,
                    null);
        }
        return weekRepository
                .findById(userId)
                .filter(week -> week.endsAt().isAfter(Instant.now(clock)))
                .map(week ->
                        new AiUsageResponse(week.getCallCount(), weeklyLimit, true, week.endsAt()))
                .orElseGet(() -> new AiUsageResponse(0, weeklyLimit, true, null));
    }

    /**
     * Holds one of the requests left for a call about to start, or throws 429 when none is left.
     * Always pair it with {@link #release}; only {@link #charge} counts the request.
     */
    public void reserve(Long userId) {
        int running = runningCalls.merge(userId, 1, Integer::sum);
        boolean allowed = false;
        AiUsageResponse usage;
        try {
            usage = current(userId);
            allowed = usage.used() + running <= usage.limit();
        } finally {
            if (!allowed) {
                release(userId);
            }
        }
        if (!allowed) {
            // Without a reset time, calls still running hold the whole limit.
            String reset =
                    usage.resetsAt() == null ? "" : " It resets at " + usage.resetsAt() + ".";
            throw new TooManyRequestsException(
                    usage.weekly()
                            ? "Weekly AI limit of " + usage.limit() + " requests reached." + reset
                            : "Daily AI limit of "
                                    + usage.limit()
                                    + " requests reached. It resets at midnight in your time"
                                    + " zone.");
        }
    }

    /** Counts one request; call it only once the learner has a valid AI answer. */
    @Transactional
    public void charge(Long userId, AiFeature feature) {
        usageRepository.increment(userId, accountService.today(userId), feature.name());
        if (billingService.weeklyAiLimit(userId).isPresent()) {
            Instant now = Instant.now(clock);
            weekRepository.increment(userId, now, now.minus(AiUsageWeek.LENGTH));
        }
    }

    public void release(Long userId) {
        runningCalls.computeIfPresent(userId, (id, running) -> running == 1 ? null : running - 1);
    }
}
