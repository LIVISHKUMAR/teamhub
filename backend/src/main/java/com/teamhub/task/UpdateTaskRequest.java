package com.teamhub.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record UpdateTaskRequest(
    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title must not exceed 200 characters")
    String title,

    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    String description,

    UUID assignedToId,

    @Size(max = 100, message = "Category must not exceed 100 characters")
    String category,

    @NotNull(message = "Priority is required")
    Priority priority,

    @NotNull(message = "Status is required")
    TaskStatus status,

    Instant dueDate
) {
}
