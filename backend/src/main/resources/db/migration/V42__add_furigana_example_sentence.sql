-- Per-kanji furigana in bracket form, 先生[せんせい]はあそこよ。 (D45). Checked against text and
-- reading by the content loader; NULL shows the reading over the whole sentence as before.
ALTER TABLE example_sentence
    ADD COLUMN furigana TEXT CHECK (furigana <> '');
