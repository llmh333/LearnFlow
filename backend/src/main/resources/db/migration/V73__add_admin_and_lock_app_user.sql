-- The owner's account: set by hand with SQL, never from the app (plan/phase-r15-admin.md).
ALTER TABLE app_user
    ADD COLUMN admin BOOLEAN NOT NULL DEFAULT FALSE;
-- A locked account keeps its data but cannot sign in or call the API; null = not locked.
ALTER TABLE app_user
    ADD COLUMN locked_at TIMESTAMPTZ;
