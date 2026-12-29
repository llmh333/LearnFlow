-- The JLPT N5/N4 word lists of V22/V23 have no clear licence (D111). They were never shown outside the
-- draft profiles; LearnFlow's own N5 list (content/ja/n5/words-*.yaml, from JMdict) replaces them. Rows
-- that the content YAML took over already name another source and stay. A word somebody reviews or a
-- lesson teaches is kept, so no progress is lost.
DELETE FROM word w
USING content_source s
WHERE s.id = w.source_id
  AND s.content_key = 'jlpt-waller'
  AND NOT EXISTS (SELECT 1 FROM srs_card c WHERE c.word_id = w.id)
  AND NOT EXISTS (SELECT 1 FROM lesson_item i WHERE i.word_id = w.id);

DELETE FROM content_source s
WHERE s.content_key = 'jlpt-waller'
  AND NOT EXISTS (SELECT 1 FROM word w WHERE w.source_id = s.id);
