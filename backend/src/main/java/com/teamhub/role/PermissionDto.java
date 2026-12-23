package com.teamhub.role;

import java.util.UUID;

public record PermissionDto(
    UUID id,
    String name,
    String description
) {
}
