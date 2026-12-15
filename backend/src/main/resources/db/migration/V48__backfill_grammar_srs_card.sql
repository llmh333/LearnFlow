-- D63: grammar points of lessons done before R6 get their cards, as lessons now create them.
-- created_at is when the lesson was done, so the backfill does not use up today's new-item limit.
-- Tested-out lessons start known, like their words (SrsService.KNOWN_INTERVAL_DAYS).
INSERT INTO srs_card (user_id, grammar_point_id, state, due_at, interval_days, ease_factor, created_at)
SELECT DISTINCT ON (p.user_id, i.grammar_point_id)
       p.user_id,
       i.grammar_point_id,
       CASE WHEN p.status = 'TESTED_OUT' THEN 'REVIEW' ELSE 'NEW' END,
       CASE WHEN p.status = 'TESTED_OUT' THEN now() + INTERVAL '4 days' ELSE now() END,
       CASE WHEN p.status = 'TESTED_OUT' THEN 4 ELSE 0 END,
       2.5,
       p.completed_at
FROM lesson_progress p
         JOIN lesson_item i ON i.lesson_id = p.lesson_id AND i.grammar_point_id IS NOT NULL
WHERE p.status IN ('COMPLETED', 'TESTED_OUT')
ORDER BY p.user_id, i.grammar_point_id, p.completed_at
ON CONFLICT DO NOTHING;
