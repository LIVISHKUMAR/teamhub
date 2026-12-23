package com.teamhub.user;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record UserDto(
    UUID id,
    String fullName,
    String email,
    String role,
    Set<String> permissions,
    boolean active,
    Instant createdAt,
    Instant updatedAt
) {
}
