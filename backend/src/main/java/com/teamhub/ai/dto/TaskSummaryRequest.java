package com.teamhub.ai.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record TaskSummaryRequest(
    @NotNull(message = "Task ID is required")
    UUID taskId
) {
}
