package com.teamhub.user;

import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
    @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
    String fullName,
    String role,
    Boolean active
) {
}
