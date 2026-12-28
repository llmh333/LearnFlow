package com.learnflow.backend.ai;

import com.learnflow.backend.ai.domain.AiOperation;
import com.learnflow.backend.ai.domain.AiTokenUsage;
import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Keeps what each provider call cost in tokens, so pricing rests on real numbers. */
@Service
public class AiTokenUsageService {

    private static final Logger log = LoggerFactory.getLogger(AiTokenUsageService.class);

    private final AiTokenUsageRepository repository;
    private final Clock clock;

    public AiTokenUsageService(AiTokenUsageRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** Never throws: a learner's answer must not fail because bookkeeping did. */
    public void record(String model, AiOperation operation, int inputTokens, int outputTokens) {
        if (inputTokens == 0 && outputTokens == 0) {
            log.warn("AI provider reported no token usage for {} on {}", operation, model);
            return;
        }
        try {
            repository.save(
                    new AiTokenUsage(
                            model, operation, inputTokens, outputTokens, Instant.now(clock)));
        } catch (RuntimeException e) {
            log.warn("Could not store AI token usage for {}: {}", operation, e.getMessage());
        }
    }
}
