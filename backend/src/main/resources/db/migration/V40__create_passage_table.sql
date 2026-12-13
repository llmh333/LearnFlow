-- A lesson's dialogue or reading text (D44). Each line is an example sentence, so lines carry the
-- sentence's reading, translation and furigana. The passage names its lesson (one per lesson), so
-- a draft passage never blocks a reviewed lesson.
CREATE TABLE passage
(
    id          BIGSERIAL PRIMARY KEY,
    content_key VARCHAR(100) NOT NULL UNIQUE,
    lesson_id   BIGINT       NOT NULL UNIQUE REFERENCES lesson (id),
    kind        VARCHAR(10)  NOT NULL CHECK (kind IN ('DIALOGUE', 'READING')),
    title       TEXT         NOT NULL CHECK (title <> ''),
    status      VARCHAR(10)  NOT NULL CHECK (status IN ('DRAFT', 'REVIEWED')),
    source_id   BIGINT       NOT NULL REFERENCES content_source (id)
);
