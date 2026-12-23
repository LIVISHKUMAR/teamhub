package com.teamhub.role;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record CreateRoleRequest(
    @NotBlank(message = "Role name is required")
    @Size(min = 2, max = 60, message = "Role name must be between 2 and 60 characters")
    String name,

    @Size(max = 255, message = "Description must not exceed 255 characters")
    String description,

    boolean isDefault,

    Set<String> permissions
) {
}
