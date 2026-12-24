-- R8 E: English opens to learners (A1 units 1–10 reviewed). Japanese accounts are unaffected: each
-- learner studies one language chosen in onboarding or the course switcher (D70).
UPDATE language SET enabled = true WHERE code = 'en';
