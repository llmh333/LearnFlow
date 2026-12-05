package com.learnflow.backend.learning.domain;

import java.io.Serializable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Composite key of {@link LessonProgress}. */
@Getter
@EqualsAndHashCode
@NoArgsConstructor
@AllArgsConstructor
public class LessonProgressId implements Serializable {

    private Long userId;
    private Long lessonId;
}
