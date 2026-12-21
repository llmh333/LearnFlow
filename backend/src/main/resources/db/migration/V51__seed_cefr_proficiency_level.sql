-- R8 (D69): CEFR levels for English, easiest first.
INSERT INTO proficiency_level (language_id, framework, code, name, rank)
SELECT l.id, 'CEFR', v.code, v.name, v.rank
FROM language l
CROSS JOIN (VALUES ('A1', 'CEFR A1', 1), ('A2', 'CEFR A2', 2), ('B1', 'CEFR B1', 3),
                   ('B2', 'CEFR B2', 4), ('C1', 'CEFR C1', 5), ('C2', 'CEFR C2', 6))
    AS v (code, name, rank)
WHERE l.code = 'en';
