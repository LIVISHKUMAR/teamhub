package com.teamhub.user;

import java.time.Instant;
import java.util.UUID;

public record TeamMemberDto(
    UUID id,
    String fullName,
    String email,
    String role,
    boolean active,
    long assignedCount,
    long completedCount,
    int workloadPercent,
    Instant createdAt
) {
}
