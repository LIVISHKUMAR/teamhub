package com.teamhub.ai.dto;

import com.teamhub.task.TaskDto;

import java.util.List;

public record NaturalLanguageSearchResponse(
    boolean aiAvailable,
    String query,
    InterpretedFilterDto interpretation,
    List<TaskDto> tasks,
    String explanation,
    String intent
) {
    public NaturalLanguageSearchResponse(
            boolean aiAvailable,
            String query,
            InterpretedFilterDto interpretation,
            List<TaskDto> tasks,
            String explanation) {
        this(aiAvailable, query, interpretation, tasks, explanation, "TASK_SEARCH");
    }
}
