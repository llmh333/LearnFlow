-- False for cards that must not use up the daily new-item limit: tested out, or added from the
-- dictionary. Existing cards keep counting; the limit only looks at cards created today.
ALTER TABLE srs_card
    ADD COLUMN counts_as_new BOOLEAN NOT NULL DEFAULT TRUE;
