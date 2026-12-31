package com.learnflow.backend.exam;

import com.learnflow.backend.exam.domain.ExamAttempt;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {

    List<ExamAttempt> findTop10ByUserIdAndExamKeyOrderByFinishedAtDesc(Long userId, String examKey);
}
