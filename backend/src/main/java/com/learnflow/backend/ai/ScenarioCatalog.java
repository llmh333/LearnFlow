package com.learnflow.backend.ai;

import com.learnflow.backend.ai.dto.response.ScenarioResponse;
import java.util.List;
import java.util.Map;

/**
 * Fixed role-play scenario presets per language (PROJECT.md §4.4). Plain constants, not domain data
 * — no table needed for 5 fixed strings per language.
 */
final class ScenarioCatalog {

    private static final List<ScenarioResponse> EN =
            List.of(
                    new ScenarioResponse("MEETING", "Business meeting"),
                    new ScenarioResponse("INTERVIEW", "Job interview"),
                    new ScenarioResponse("RESTAURANT", "At a restaurant"),
                    new ScenarioResponse("TRAVEL", "Traveling"),
                    new ScenarioResponse("DAILY", "Daily conversation"));

    private static final List<ScenarioResponse> ZH =
            List.of(
                    new ScenarioResponse("RESTAURANT", "At a restaurant"),
                    new ScenarioResponse("SHOPPING", "Shopping"),
                    new ScenarioResponse("WORK", "At work"),
                    new ScenarioResponse("TRAVEL", "Traveling"),
                    new ScenarioResponse("DAILY", "Daily conversation"));

    // D67: scenes an N5 learner meets first, plus a conversation about a finished unit.
    private static final List<ScenarioResponse> JA =
            List.of(
                    new ScenarioResponse("SELF_INTRO", "Introducing yourself"),
                    new ScenarioResponse("CONVENIENCE_STORE", "At a convenience store"),
                    new ScenarioResponse("RESTAURANT", "At a restaurant"),
                    new ScenarioResponse("STATION", "At the train station"),
                    new ScenarioResponse("DAILY", "Daily conversation"),
                    new ScenarioResponse(AiTutorService.UNIT_SCENARIO, "A unit I learned"));

    private static final Map<String, List<ScenarioResponse>> BY_LANGUAGE =
            Map.of("en", EN, "zh", ZH, "ja", JA);

    private ScenarioCatalog() {}

    static List<ScenarioResponse> forLanguage(String languageCode) {
        return BY_LANGUAGE.getOrDefault(languageCode, List.of());
    }
}
