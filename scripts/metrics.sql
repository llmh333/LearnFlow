-- Product numbers for the owner: sign-ups, first lesson, retention, AI cost and feedback.
-- Read-only. On the server:
--   docker exec -i learnflow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
--     < /opt/learnflow/scripts/metrics.sql
-- Days are the learner's own days (user_profile.timezone), as in the app.
-- A percentage only counts learners who have had enough days to come back.
BEGIN TRANSACTION READ ONLY;

\echo
\echo '== 1. Sign-up to first lesson, by sign-up week =='
WITH learner AS (
    SELECT u.id, u.created_at, p.onboarded_at,
           (u.created_at AT TIME ZONE p.timezone)::date AS signup_day
    FROM app_user u
             JOIN user_profile p ON p.user_id = u.id
), first_lesson AS (
    SELECT user_id, min(local_date) AS first_day
    FROM activity_log
    WHERE activity_type = 'LESSON'
    GROUP BY user_id
)
SELECT date_trunc('week', l.signup_day)::date                                     AS week,
       count(*)                                                                   AS signed_up,
       count(l.onboarded_at)                                                      AS onboarded,
       count(f.user_id)                                                           AS lesson_1_done,
       round(100.0 * count(*) FILTER (WHERE f.first_day = l.signup_day) / count(*)) AS pct_same_day
FROM learner l
         LEFT JOIN first_lesson f ON f.user_id = l.id
GROUP BY 1
ORDER BY 1 DESC
LIMIT 12;

\echo
\echo '== 2. Came back exactly 1, 7 and 30 days after signing up (goal: 35 / 15 / 8) =='
WITH learner AS (
    SELECT u.id,
           (u.created_at AT TIME ZONE p.timezone)::date AS signup_day,
           (now() AT TIME ZONE p.timezone)::date        AS today
    FROM app_user u
             JOIN user_profile p ON p.user_id = u.id
), step AS (
    SELECT n FROM (VALUES (1), (7), (30)) AS v (n)
)
SELECT 'D' || s.n                                             AS day,
       count(*)                                               AS learners,
       count(*) FILTER (WHERE c.back)                         AS came_back,
       round(100.0 * count(*) FILTER (WHERE c.back) / count(*), 1) AS pct
FROM step s
         -- Only days that are over: today may still bring them back.
         JOIN learner l ON l.signup_day + s.n < l.today
         CROSS JOIN LATERAL (SELECT EXISTS (SELECT 1
                                            FROM activity_log a
                                            WHERE a.user_id = l.id
                                              AND a.local_date = l.signup_day + s.n) AS back) c
GROUP BY s.n
ORDER BY s.n;

\echo
\echo '== 3. Active learners by week (studied 3+ days is the number to watch) =='
SELECT date_trunc('week', local_date)::date   AS week,
       count(*)                               AS active,
       count(*) FILTER (WHERE days >= 3)      AS active_3_days,
       sum(minutes)                           AS minutes
FROM (SELECT user_id, date_trunc('week', local_date) AS local_date,
             count(DISTINCT local_date) AS days, sum(duration_seconds) / 60 AS minutes
      FROM activity_log
      GROUP BY user_id, date_trunc('week', local_date)) w
GROUP BY 1
ORDER BY 1 DESC
LIMIT 12;

\echo
\echo '== 4. AI calls by learners per day (Groq limits apply to the whole app) =='
SELECT local_date, count(DISTINCT user_id) AS learners, sum(call_count) AS calls,
       max(per_user) AS most_by_one_learner
FROM (SELECT *, sum(call_count) OVER (PARTITION BY user_id, local_date) AS per_user
      FROM ai_usage) u
GROUP BY local_date
ORDER BY local_date DESC
LIMIT 14;

\echo
\echo '== 5. Real tokens per AI call, last 30 days =='
-- Cost of a call = avg_input * input price + avg_output * output price of the model.
SELECT model, operation, count(*) AS calls, round(avg(input_tokens)) AS avg_input,
       round(avg(output_tokens)) AS avg_output,
       sum(input_tokens) AS total_input, sum(output_tokens) AS total_output
FROM ai_token_usage
WHERE created_at > now() - INTERVAL '30 days'
GROUP BY model, operation
ORDER BY calls DESC;

\echo
\echo '== 6. Lessons learners find hardest (10+ results) =='
SELECT l.content_key, l.title, count(*) AS results, round(avg(lp.score)) AS avg_score,
       count(*) FILTER (WHERE lp.score < 60) AS below_60
FROM lesson_progress lp
         JOIN lesson l ON l.id = lp.lesson_id
WHERE lp.score IS NOT NULL
GROUP BY l.content_key, l.title
HAVING count(*) >= 10
ORDER BY avg_score
LIMIT 10;

\echo
\echo '== 7. Newest feedback =='
SELECT to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS at,
       category, page, message
FROM feedback
ORDER BY created_at DESC
LIMIT 20;

ROLLBACK;
