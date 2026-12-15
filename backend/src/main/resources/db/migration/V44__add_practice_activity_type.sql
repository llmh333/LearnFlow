-- D58: a practice session counts toward minutes studied and the streak, like a lesson.
ALTER TABLE activity_log DROP CONSTRAINT activity_log_activity_type_check;
ALTER TABLE activity_log
    ADD CONSTRAINT activity_log_activity_type_check
        CHECK (activity_type IN ('LESSON', 'TEST_OUT', 'PRACTICE'));
