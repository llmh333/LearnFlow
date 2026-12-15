package com.learnflow.backend.learning.domain;

/** What a learner finished (D29); reviews live in {@code review_log}, not here. */
public enum ActivityType {
    LESSON,
    TEST_OUT,
    /** A practice session (D58); no lesson or course. */
    PRACTICE
}
