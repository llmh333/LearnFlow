package com.learnflow.backend.account;

import com.learnflow.backend.account.domain.UserProfile;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    /** Learners who asked for the reminder email, plus the given ones. */
    @Query("select p from UserProfile p where p.reminderEnabled = true or p.userId in :userIds")
    List<UserProfile> findForReminders(Collection<Long> userIds);
}
