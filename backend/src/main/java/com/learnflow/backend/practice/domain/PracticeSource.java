package com.learnflow.backend.practice.domain;

/** Where a practice session takes its sentences or kana from (D55). */
public enum PracticeSource {
    /** Everything done lessons teach: never practised first, then the lowest scores. */
    MIXED,
    /** Only the done lessons of one unit. */
    UNIT,
    /** Only what was last scored below 50 in the last 30 days. */
    MISTAKES
}
