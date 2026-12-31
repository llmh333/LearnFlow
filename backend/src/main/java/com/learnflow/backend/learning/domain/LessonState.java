package com.learnflow.backend.learning.domain;

/** What a lesson looks like to the user, derived from stored progress and the unlock rule. */
public enum LessonState {
    LOCKED,
    /** Not done, and outside what the learner's plan allows (D125). */
    PRO,
    AVAILABLE,
    COMPLETED,
    TESTED_OUT;

    public boolean isDone() {
        return this == COMPLETED || this == TESTED_OUT;
    }
}
