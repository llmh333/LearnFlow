-- R8 (D71, D74): inflected forms of a word (went, boxes, going), so tapping a form in an English
-- sentence finds its dictionary word. Irregular forms come from the content files, regular ones
-- from the language's rules at import. Empty for languages without inflected spellings here (ja).
ALTER TABLE word
    ADD COLUMN forms TEXT[] NOT NULL DEFAULT '{}' CHECK (array_position(forms, NULL) IS NULL);
