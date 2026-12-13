package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.Passage;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PassageRepository extends JpaRepository<Passage, Long> {

    Optional<Passage> findByLesson_Id(Long lessonId);
}
