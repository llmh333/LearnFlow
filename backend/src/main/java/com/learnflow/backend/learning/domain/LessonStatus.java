package com.learnflow.backend.learning.domain;

/** Stored progress of a lesson. A lesson with no row is not started. */
public enum LessonStatus {
    STARTED,
    COMPLETED,
    TESTED_OUT;

    public boolean isDone() {
        return this != STARTED;
    }
}
