package com.learnflow.backend.common.web;

/**
 * Every HTTP path of the API, in one place. Controllers, security rules and filters reference these
 * constants; no other class writes a path literal.
 *
 * <p>Annotation values must be compile-time constants, so these are {@code static final String}
 * fields rather than enum values. Each version is a nested class matching the controller package
 * {@code <module>.api.vN}. A module's {@code BASE} is the class-level {@code @RequestMapping}; the
 * other fields are the method-level paths relative to it.
 */
public final class ApiPaths {

    public static final String ROOT = "/api";

    private ApiPaths() {}

    public static final class V1 {

        public static final String ROOT = ApiPaths.ROOT + "/v1";

        private V1() {}

        public static final class Health {
            public static final String BASE = V1.ROOT + "/health";

            private Health() {}
        }

        public static final class Auth {
            public static final String BASE = V1.ROOT + "/auth";
            public static final String REGISTER = "/register";
            public static final String LOGIN = "/login";
            public static final String REFRESH = "/refresh";
            public static final String LOGOUT = "/logout";
            public static final String CHANGE_PASSWORD = "/change-password";
            public static final String PASSWORD_RESET_REQUEST = "/password-reset/request";
            public static final String PASSWORD_RESET_VERIFY = "/password-reset/verify";
            public static final String PASSWORD_RESET_CONFIRM = "/password-reset/confirm";
            public static final String EMAIL_VERIFICATION_REQUEST = "/email-verification/request";
            public static final String EMAIL_VERIFICATION_CONFIRM = "/email-verification/confirm";
            public static final String ME = "/me";
            public static final String DELETE_ACCOUNT = "/delete-account";

            private Auth() {}
        }

        public static final class Account {
            public static final String BASE = V1.ROOT + "/account";
            public static final String PROFILE = "/profile";

            private Account() {}
        }

        public static final class Billing {
            public static final String BASE = V1.ROOT + "/billing";
            public static final String PLAN = "/plan";

            private Billing() {}
        }

        /** Caddy serves these on the admin subdomain only. */
        public static final class Admin {
            public static final String BASE = V1.ROOT + "/admin";
            public static final String STATS = "/stats";
            public static final String USERS = "/users";
            public static final String USER = "/users/{userId}";
            public static final String LOCK = "/users/{userId}/lock";
            public static final String UNLOCK = "/users/{userId}/unlock";
            public static final String PRO = "/users/{userId}/pro";

            private Admin() {}
        }

        public static final class Languages {
            public static final String BASE = V1.ROOT + "/languages";

            private Languages() {}
        }

        public static final class Curriculum {
            public static final String BASE = V1.ROOT + "/curriculum";
            public static final String COURSES = "/courses";

            private Curriculum() {}
        }

        public static final class Dictionary {
            public static final String BASE = V1.ROOT + "/dictionary";
            public static final String WORDS = "/words";
            public static final String WORD = "/words/{id}";
            public static final String LEVELS = "/levels";
            public static final String LOOKUP = "/lookup";

            private Dictionary() {}
        }

        public static final class Learning {
            public static final String BASE = V1.ROOT + "/learning";
            public static final String COURSE = "/courses/{courseKey}";
            public static final String UNIT_TEST = "/courses/{courseKey}/units/{unitKey}/test";
            public static final String UNIT_TASK = "/courses/{courseKey}/units/{unitKey}/task";
            public static final String UNIT_TEST_OUT =
                    "/courses/{courseKey}/units/{unitKey}/test-out";
            public static final String LESSON = "/lessons/{lessonKey}";
            public static final String LESSON_COMPLETE = "/lessons/{lessonKey}/complete";
            public static final String KANA = "/kana";
            public static final String TODAY = "/today";
            public static final String PROGRESS = "/progress";
            public static final String COURSE_TEST = "/courses/{courseKey}/test";
            public static final String COURSE_TEST_OUT = "/courses/{courseKey}/test-out";
            public static final String SKILL_ATTEMPTS = "/skill-attempts";
            public static final String GRAMMAR = "/grammar";
            public static final String GRAMMAR_POINT = "/grammar/{grammarKey}";

            private Learning() {}
        }

        public static final class Reviews {
            public static final String BASE = V1.ROOT + "/reviews";
            public static final String DUE = "/due";
            public static final String CARD = "/{cardId}";
            public static final String WORD = "/words/{wordId}";

            private Reviews() {}
        }

        public static final class Practice {
            public static final String BASE = V1.ROOT + "/practice";
            public static final String SKILL = "/{skill}";
            public static final String DIALOGUES = "/dialogues";
            public static final String SESSIONS = "/sessions";

            private Practice() {}
        }

        public static final class Mistakes {
            public static final String BASE = V1.ROOT + "/mistakes";
            public static final String DUE = "/due";

            private Mistakes() {}
        }

        /** Mock exams (D127). */
        public static final class Exams {
            public static final String BASE = V1.ROOT + "/exams";
            public static final String EXAM = "/{examKey}";
            public static final String ATTEMPTS = "/{examKey}/attempts";

            private Exams() {}
        }

        public static final class Feedback {
            public static final String BASE = V1.ROOT + "/feedback";

            private Feedback() {}
        }

        /** Study reminders shown by the browser (Web Push). */
        public static final class Push {
            public static final String BASE = V1.ROOT + "/push";
            public static final String SUBSCRIBE = "/subscribe";
            public static final String UNSUBSCRIBE = "/unsubscribe";

            private Push() {}
        }

        public static final class Ai {
            public static final String BASE = V1.ROOT + "/ai";
            public static final String USAGE = "/usage";
            public static final String GRAMMAR_EXPLAIN = "/grammar/explain";
            public static final String EXAMPLES_GENERATE = "/examples/generate";
            public static final String SENTENCE_CORRECT = "/sentence/correct";
            public static final String SCENARIOS = "/scenarios";
            public static final String CONVERSATION_START = "/conversation/message";
            public static final String CONVERSATION_MESSAGE = "/conversation/{id}/message";
            public static final String CONVERSATION_STREAM = "/conversation/{id}/stream";
            public static final String CONVERSATION_END = "/conversation/{id}/end";
            public static final String CONVERSATIONS = "/conversations";
            public static final String CONVERSATION = "/conversations/{id}";

            private Ai() {}
        }
    }
}
