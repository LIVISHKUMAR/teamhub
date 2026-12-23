package com.teamhub.mcp;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record McpQueryRequest(
    @NotBlank(message = "Query is required")
    @Size(max = 500, message = "Query must not exceed 500 characters")
    String query
) {
}
