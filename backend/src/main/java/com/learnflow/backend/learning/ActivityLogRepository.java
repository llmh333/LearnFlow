package com.learnflow.backend.learning;

import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    /** [local date, total seconds] per day since {@code from}, for minutes and the streak. */
    @Query(
            "select a.localDate, sum(a.durationSeconds) from ActivityLog a where a.userId = :userId"
                    + " and a.localDate >= :from group by a.localDate")
    List<Object[]> sumSecondsByDaySince(Long userId, LocalDate from);

    List<ActivityLog> findByUserIdAndLocalDateAndActivityType(
            Long userId, LocalDate localDate, ActivityType activityType);
}
