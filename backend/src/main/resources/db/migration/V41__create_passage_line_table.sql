-- Lines of a passage, in order; each line is one example sentence (D44).
CREATE TABLE passage_line
(
    passage_id  BIGINT NOT NULL REFERENCES passage (id) ON DELETE CASCADE,
    position    INT    NOT NULL CHECK (position >= 0),
    speaker     VARCHAR(30) CHECK (speaker <> ''),
    sentence_id BIGINT NOT NULL REFERENCES example_sentence (id),
    PRIMARY KEY (passage_id, position)
);

CREATE INDEX idx_passage_line_sentence ON passage_line (sentence_id);
