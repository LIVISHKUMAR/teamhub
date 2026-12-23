package com.teamhub.ai.dto;

import com.teamhub.task.Priority;

public record TaskSuggestionResponse(
    boolean aiAvailable,
    String message,
    String category,
    Priority priority,
    Complexity complexity,
    String estimatedEffort,
    String suggestedDueDateRange,
    String reasoning
) {
    public static TaskSuggestionResponse unavailable(String reason) {
        return new TaskSuggestionResponse(false, reason, null, null, null, null, null, null);
    }
}
