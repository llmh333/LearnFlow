package com.learnflow.backend.srs;

import com.learnflow.backend.srs.domain.ReviewLog;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReviewLogRepository extends JpaRepository<ReviewLog, Long> {

    /** [local date, total response ms] per day since {@code from}; a listed day had reviews. */
    @Query(
            "select r.localDate, sum(coalesce(r.responseMs, 0)) from ReviewLog r where r.userId ="
                    + " :userId and r.localDate >= :from group by r.localDate")
    List<Object[]> sumResponseMsByDaySince(Long userId, LocalDate from);

    long countByUserIdAndLocalDate(Long userId, LocalDate localDate);

    /** [question type, answers, answers not rated AGAIN] since {@code from}. */
    @Query(
            "select r.questionType, count(r), sum(case when r.rating ="
                    + " com.learnflow.backend.srs.domain.Rating.AGAIN then 0 else 1 end) from"
                    + " ReviewLog r where r.userId = :userId and r.localDate >= :from group by"
                    + " r.questionType")
    List<Object[]> countAnswersByQuestionTypeSince(Long userId, LocalDate from);
}
