-- R9 E: Chinese opens to learners (HSK 1 units 0–5 reviewed). Other accounts are unaffected: each
-- learner studies one language chosen in onboarding or the course switcher (D70).
UPDATE language SET enabled = true WHERE code = 'zh';
