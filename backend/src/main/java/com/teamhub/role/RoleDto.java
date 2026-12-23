package com.teamhub.role;

import java.util.Set;
import java.util.UUID;

public record RoleDto(
    UUID id,
    String name,
    String description,
    boolean isDefault,
    boolean systemRole,
    Set<String> permissions
) {
}
