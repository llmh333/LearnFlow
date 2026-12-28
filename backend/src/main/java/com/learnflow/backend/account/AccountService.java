package com.learnflow.backend.account;

import com.learnflow.backend.account.domain.UserProfile;
import com.learnflow.backend.account.dto.request.UpdateProfileRequest;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.language.LanguageService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Learner profile, and the one place that turns "now" into the learner's local day (D7). */
@Service
@Transactional
public class AccountService {

    private static final Set<Integer> DAILY_MINUTES = Set.of(5, 10, 15, 20);
    private static final short DEFAULT_DAILY_MINUTES = 10;
    private static final short DEFAULT_DAILY_NEW_ITEMS = 10;

    /** Everyone starts with the language the app first taught; onboarding may change it (D77). */
    private static final String DEFAULT_STUDY_LANGUAGE = "ja";

    private final UserProfileRepository profileRepository;
    private final LanguageService languageService;
    private final Clock clock;

    public AccountService(
            UserProfileRepository profileRepository, LanguageService languageService, Clock clock) {
        this.profileRepository = profileRepository;
        this.languageService = languageService;
        this.clock = clock;
    }

    /** Called once by registration, in the same transaction that creates the user. */
    public void createProfile(Long userId, String timezone) {
        profileRepository.save(
                new UserProfile(
                        userId,
                        validTimezone(timezone),
                        DEFAULT_DAILY_MINUTES,
                        DEFAULT_DAILY_NEW_ITEMS,
                        languageService.getByCode(DEFAULT_STUDY_LANGUAGE),
                        Instant.now(clock)));
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        return ProfileResponse.from(find(userId));
    }

    public ProfileResponse updateProfile(Long userId, UpdateProfileRequest request) {
        UserProfile profile = find(userId);
        if (request.timezone() != null) {
            profile.setTimezone(validTimezone(request.timezone()));
        }
        if (request.goal() != null) {
            profile.setGoal(request.goal());
        }
        if (request.dailyMinutes() != null) {
            if (!DAILY_MINUTES.contains(request.dailyMinutes())) {
                throw new BadRequestException("dailyMinutes", "must be one of 5, 10, 15, 20");
            }
            profile.setDailyMinutes(request.dailyMinutes().shortValue());
        }
        if (request.dailyNewItems() != null) {
            profile.setDailyNewItems(request.dailyNewItems().shortValue());
        }
        if (request.studyLanguage() != null) {
            profile.setStudyLanguage(
                    languageService
                            .findEnabled(request.studyLanguage())
                            .orElseThrow(() ->
                                    new BadRequestException(
                                            "studyLanguage",
                                            "must be a language the app teaches")));
        }
        // Onboarding ends by saving the language to study; it no longer asks for a goal.
        if (profile.getOnboardedAt() == null
                && (request.studyLanguage() != null || request.goal() != null)) {
            profile.setOnboardedAt(Instant.now(clock));
        }
        if (request.reminderEnabled() != null) {
            profile.setReminderEnabled(request.reminderEnabled());
        }
        if (request.reminderHour() != null) {
            profile.setReminderHour(request.reminderHour().shortValue());
        }
        profile.setUpdatedAt(Instant.now(clock));
        return ProfileResponse.from(profile);
    }

    /**
     * Learners whose reminder is due now: they get it by email or by push ({@code pushUserIds}),
     * their local clock shows their reminder hour and none was sent on their local date yet (R7).
     */
    @Transactional(readOnly = true)
    public List<Long> remindersDue(Set<Long> pushUserIds) {
        Instant now = Instant.now(clock);
        return profileRepository.findForReminders(pushUserIds).stream()
                .filter(p -> {
                    ZonedDateTime local = now.atZone(ZoneId.of(p.getTimezone()));
                    return local.getHour() == p.getReminderHour()
                            && !local.toLocalDate().equals(p.getReminderSentOn());
                })
                .map(UserProfile::getUserId)
                .toList();
    }

    /** Whether the learner asked for the reminder email. */
    @Transactional(readOnly = true)
    public boolean wantsReminderEmail(Long userId) {
        return find(userId).isReminderEnabled();
    }

    /** Records that today's reminder was handled, so the next run skips this learner. */
    public void markReminderHandled(Long userId) {
        find(userId).setReminderSentOn(today(userId));
    }

    /** Code of the language the learner studies now; every learning page uses only it (D70). */
    @Transactional(readOnly = true)
    public String studyLanguage(Long userId) {
        return find(userId).getStudyLanguage().getCode();
    }

    /** Today in the learner's timezone — use this, never a UTC date, for any per-day rule. */
    @Transactional(readOnly = true)
    public LocalDate today(Long userId) {
        return LocalDate.now(clock.withZone(ZoneId.of(find(userId).getTimezone())));
    }

    /** Midnight of the learner's today, as an instant: the lower bound for "created today". */
    @Transactional(readOnly = true)
    public Instant startOfToday(Long userId) {
        ZoneId zone = ZoneId.of(find(userId).getTimezone());
        return LocalDate.now(clock.withZone(zone)).atStartOfDay(zone).toInstant();
    }

    private UserProfile find(Long userId) {
        return profileRepository
                .findById(userId)
                .orElseThrow(() -> new NotFoundException("Profile not found for user " + userId));
    }

    /**
     * Only IANA region ids ("Asia/Ho_Chi_Minh"), not offsets like "+07:00" that ignore DST rules.
     */
    private static String validTimezone(String timezone) {
        if (timezone == null || !ZoneId.getAvailableZoneIds().contains(timezone)) {
            throw new BadRequestException(
                    "timezone", "must be an IANA time zone such as Asia/Ho_Chi_Minh");
        }
        return timezone;
    }
}
