-- Gives an account paid Pro months, for payments taken by hand (D125). On the server:
--   docker exec -i learnflow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"' _ \
--     -v email=learner@example.com -v months=1 -v reference=FT26123456789 \
--     < /opt/learnflow/scripts/grant-pro.sql
-- It prints the new period; "(0 rows)" means no account has that email.
-- A renewal starts when the current period ends. A reference (the bank transfer) works only once.
-- To undo: DELETE FROM subscription WHERE reference = '...'; only for the account's last period.
-- shortcut: a period that ends at a shorter month end keeps that day (31/01, 28/02, 28/03); add the
-- lost days by hand if a learner asks.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL timezone = 'Asia/Ho_Chi_Minh';

INSERT INTO subscription (user_id, starts_at, ends_at, reference, created_at)
SELECT p.user_id, p.starts_at, p.starts_at + make_interval(months => :'months'::int), :'reference', now()
FROM (SELECT u.id AS user_id, greatest(now(), max(s.ends_at)) AS starts_at
      FROM app_user u
               LEFT JOIN subscription s ON s.user_id = u.id
      WHERE u.email = lower(trim(:'email'))
      GROUP BY u.id) p
RETURNING user_id, starts_at, ends_at;

COMMIT;
