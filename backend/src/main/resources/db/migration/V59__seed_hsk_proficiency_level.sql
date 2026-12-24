-- R9 (D81): HSK levels for Chinese, easiest first. Only HSK 1 has content.
INSERT INTO proficiency_level (language_id, framework, code, name, rank)
SELECT l.id, 'HSK', v.code, v.name, v.rank
FROM language l
CROSS JOIN (VALUES ('HSK1', 'HSK 1', 1), ('HSK2', 'HSK 2', 2), ('HSK3', 'HSK 3', 3),
                   ('HSK4', 'HSK 4', 4), ('HSK5', 'HSK 5', 5), ('HSK6', 'HSK 6', 6))
    AS v (code, name, rank)
WHERE l.code = 'zh';
