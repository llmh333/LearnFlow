package com.learnflow.backend.srs;

import com.learnflow.backend.srs.domain.ReviewLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewLogRepository extends JpaRepository<ReviewLog, Long> {}
