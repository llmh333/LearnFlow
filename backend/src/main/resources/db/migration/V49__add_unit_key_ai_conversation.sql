-- D67: a conversation about a unit the learner finished. Plain content key, like scenario: the
-- unit may be renamed or removed by a content import and the conversation must survive that.
ALTER TABLE ai_conversation
    ADD COLUMN unit_key VARCHAR(100);
