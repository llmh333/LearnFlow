package com.learnflow.backend.ai;

import com.learnflow.backend.ai.domain.AiTokenUsage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiTokenUsageRepository extends JpaRepository<AiTokenUsage, Long> {}
