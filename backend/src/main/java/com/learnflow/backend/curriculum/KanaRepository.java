package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.Kana;
import com.learnflow.backend.curriculum.domain.KanaScript;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KanaRepository extends JpaRepository<Kana, Long> {

    List<Kana> findByScriptOrderByPositionAsc(KanaScript script);
}
