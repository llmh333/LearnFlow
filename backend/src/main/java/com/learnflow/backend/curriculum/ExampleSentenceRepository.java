package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.ExampleSentence;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ExampleSentenceRepository extends JpaRepository<ExampleSentence, Long> {

    @Query("select s.id from ExampleSentence s where s.id in :ids")
    List<Long> findExistingIds(Collection<Long> ids);

    List<ExampleSentence> findByContentKeyIn(Collection<String> contentKeys);
}
