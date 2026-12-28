package com.learnflow.backend.ai;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.ai.domain.AiFeature;
import com.learnflow.backend.ai.dto.response.AiUsageResponse;
import com.learnflow.backend.common.error.TooManyRequestsException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Daily AI quota per user, counted on the user's local day (D7, D8). Only calls that gave a valid
 * answer count (D97), so a failure on our side never costs the learner a request.
 */
@Service
public class AiUsageService {

    private final AiUsageRepository usageRepository;
    private final AccountService accountService;
    private final AIProperties properties;

    // shortcut: calls in progress are known to this instance only; move them to the DB to run two.
    private final Map<Long, Integer> runningCalls = new ConcurrentHashMap<>();

    public AiUsageService(
            AiUsageRepository usageRepository,
            AccountService accountService,
            AIProperties properties) {
        this.usageRepository = usageRepository;
        this.accountService = accountService;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public AiUsageResponse today(Long userId) {
        return new AiUsageResponse(
                usageRepository.totalCalls(userId, accountService.today(userId)),
                properties.dailyQuota());
    }

    /**
     * Holds one of today's requests for a call about to start, or throws 429 when none is left.
     * Always pair it with {@link #release}; only {@link #charge} counts the request.
     */
    public void reserve(Long userId) {
        int running = runningCalls.merge(userId, 1, Integer::sum);
        boolean allowed = false;
        try {
            allowed = today(userId).used() + running <= properties.dailyQuota();
        } finally {
            if (!allowed) {
                release(userId);
            }
        }
        if (!allowed) {
            throw new TooManyRequestsException(
                    "Daily AI limit of "
                            + properties.dailyQuota()
                            + " requests reached. It resets at midnight in your time zone.");
        }
    }

    /** Counts one request; call it only once the learner has a valid AI answer. */
    @Transactional
    public void charge(Long userId, AiFeature feature) {
        usageRepository.increment(userId, accountService.today(userId), feature.name());
    }

    public void release(Long userId) {
        runningCalls.computeIfPresent(userId, (id, running) -> running == 1 ? null : running - 1);
    }
}
