package com.teamhub.ai.dto;

import com.teamhub.task.Priority;
import com.teamhub.task.TaskStatus;

public record InterpretedFilterDto(
    String keyword,
    TaskStatus status,
    Priority priority,
    String assignedUser,
    boolean overdueOnly,
    String sortBy,
    String sortDirection
) {
}
