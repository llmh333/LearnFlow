package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.Lesson;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    Optional<Lesson> findByContentKey(String contentKey);

    List<Lesson> findByContentKeyIn(Collection<String> contentKeys);
}
