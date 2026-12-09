-- D34: what a learner can do after finishing a unit ("bây giờ bạn có thể…"), shown on the progress
-- screen. Content, so it comes from the YAML through ContentImporter; empty for units without any.
ALTER TABLE unit
    ADD COLUMN can_do TEXT[] NOT NULL DEFAULT '{}';
