package com.teamhub.task;

import java.time.Instant;
import java.util.UUID;

public record TaskActivityLogDto(
    UUID id,
    String actorName,
    String action,
    String details,
    Instant createdAt
) {
}
