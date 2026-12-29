-- The task closing a unit (D115): steps in Vietnamese, then the sentences (content keys) to hear
-- before answering and to compare with afterwards. Empty until the content import fills them.
ALTER TABLE unit
    ADD COLUMN task_steps  TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN task_listen TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN task_model  TEXT[] NOT NULL DEFAULT '{}';

-- Two questions about a passage (D115): its main idea, and a detail. The first option is right.
ALTER TABLE passage
    ADD COLUMN gist     TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN question TEXT,
    ADD COLUMN answers  TEXT[] NOT NULL DEFAULT '{}';
