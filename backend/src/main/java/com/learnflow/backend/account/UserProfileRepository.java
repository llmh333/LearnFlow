package com.learnflow.backend.account;

import com.learnflow.backend.account.domain.UserProfile;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    List<UserProfile> findByReminderEnabledTrue();
}
