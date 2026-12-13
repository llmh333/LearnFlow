package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.Passage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PassageRepository extends JpaRepository<Passage, Long> {}
