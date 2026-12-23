package com.teamhub.ai.dto;

import java.util.List;

public record TaskSummaryResponse(
    boolean aiAvailable,
    String message,
    String whatNeedsToBeDone,
    String whyRequired,
    List<String> importantActivities,
    String expectedOutcome
) {
    public static TaskSummaryResponse unavailable(String reason) {
        return new TaskSummaryResponse(false, reason, null, null, List.of(), null);
    }
}
