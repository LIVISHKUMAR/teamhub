package com.teamhub.task;

import java.time.Instant;
import java.util.UUID;

public record TaskDto(
    UUID id,
    String title,
    String description,
    TaskUserSummaryDto assignedTo,
    TaskUserSummaryDto createdBy,
    String category,
    Priority priority,
    TaskStatus status,
    Instant dueDate,
    Instant createdAt,
    Instant updatedAt
) {
}
