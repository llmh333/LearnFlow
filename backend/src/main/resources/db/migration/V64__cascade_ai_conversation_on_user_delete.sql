-- Deleting an account removes everything it owns. Every other per-user table already cascades.
ALTER TABLE ai_conversation
    DROP CONSTRAINT ai_conversation_user_id_fkey,
    ADD CONSTRAINT ai_conversation_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE;
