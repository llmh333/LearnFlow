package com.learnflow.backend.learning.domain;

/** What a lesson looks like to the user, derived from stored progress and the unlock rule. */
public enum LessonState {
    LOCKED,
    AVAILABLE,
    COMPLETED,
    TESTED_OUT;

    public boolean isDone() {
        return this == COMPLETED || this == TESTED_OUT;
    }
}
