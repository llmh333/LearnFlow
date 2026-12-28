-- Tokens the AI provider billed, one row per answered HTTP call, to work out the real cost per
-- operation. Holds no user and no text; ai_usage has the calls per learner.
CREATE TABLE ai_token_usage
(
    id            BIGSERIAL PRIMARY KEY,
    model         VARCHAR(100) NOT NULL,
    operation     VARCHAR(30)  NOT NULL CHECK (operation IN ('GRAMMAR_EXPLAIN', 'EXAMPLES',
                                                             'SENTENCE_CORRECTION', 'MISTAKE_ANALYSIS',
                                                             'CONVERSATION', 'CONVERSATION_SUMMARY')),
    input_tokens  INT          NOT NULL CHECK (input_tokens >= 0),
    output_tokens INT          NOT NULL CHECK (output_tokens >= 0),
    created_at    TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_ai_token_usage_created ON ai_token_usage (created_at);
