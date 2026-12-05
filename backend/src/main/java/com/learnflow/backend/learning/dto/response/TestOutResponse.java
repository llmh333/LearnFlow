package com.learnflow.backend.learning.dto.response;

import java.util.List;

/** Result of a unit placement test. Nothing is stored when it is not passed. */
public record TestOutResponse(
        boolean passed, int passScore, List<String> testedOutLessonKeys, String nextLessonKey) {}
