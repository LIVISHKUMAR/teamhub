package com.teamhub.mcp;

import java.util.Map;

public record McpQueryResponse(
    boolean aiAvailable,
    String query,
    String selectedTool,
    Map<String, Object> toolArguments,
    String mcpRawOutput,
    String answer
) {
}
