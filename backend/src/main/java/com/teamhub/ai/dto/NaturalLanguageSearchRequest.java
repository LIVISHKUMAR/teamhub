package com.teamhub.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NaturalLanguageSearchRequest(
    @NotBlank(message = "Search query is required")
    @Size(max = 500, message = "Query must not exceed 500 characters")
    String query
) {
}
