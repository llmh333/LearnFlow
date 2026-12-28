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
                    new ScenarioResponse("MEETING", "Họp công việc"),
                    new ScenarioResponse("INTERVIEW", "Phỏng vấn xin việc"),
                    new ScenarioResponse("RESTAURANT", "Ở nhà hàng"),
                    new ScenarioResponse("TRAVEL", "Du lịch"),
                    new ScenarioResponse("DAILY", "Chuyện hằng ngày"));

    private static final List<ScenarioResponse> ZH =
            List.of(
                    new ScenarioResponse("RESTAURANT", "Ở nhà hàng"),
                    new ScenarioResponse("SHOPPING", "Mua sắm"),
                    new ScenarioResponse("WORK", "Ở chỗ làm"),
                    new ScenarioResponse("TRAVEL", "Du lịch"),
                    new ScenarioResponse("DAILY", "Chuyện hằng ngày"));

    // D67: scenes an N5 learner meets first, plus a conversation about a finished unit.
    private static final List<ScenarioResponse> JA =
            List.of(
                    new ScenarioResponse("SELF_INTRO", "Tự giới thiệu"),
                    new ScenarioResponse("CONVENIENCE_STORE", "Ở cửa hàng tiện lợi"),
                    new ScenarioResponse("RESTAURANT", "Ở nhà hàng"),
                    new ScenarioResponse("STATION", "Ở ga tàu"),
                    new ScenarioResponse("DAILY", "Chuyện hằng ngày"),
                    new ScenarioResponse(AiTutorService.UNIT_SCENARIO, "Một chương đã học"));

    private static final Map<String, List<ScenarioResponse>> BY_LANGUAGE =
            Map.of("en", EN, "zh", ZH, "ja", JA);

    private ScenarioCatalog() {}

    static List<ScenarioResponse> forLanguage(String languageCode) {
        return BY_LANGUAGE.getOrDefault(languageCode, List.of());
    }
}
