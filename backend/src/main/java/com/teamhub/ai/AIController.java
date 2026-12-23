package com.teamhub.ai;

import com.teamhub.ai.dto.*;
import com.teamhub.ai.provider.AIProvider;
import com.teamhub.ai.service.AIService;
import com.teamhub.mcp.McpAiBridgeService;
import com.teamhub.mcp.McpQueryRequest;
import com.teamhub.mcp.McpQueryResponse;
import com.teamhub.security.CurrentUser;
import com.teamhub.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@Tag(name = "AI Assistant", description = "Ollama-powered task classification, summarization, and natural-language search")
public class AIController {

    private final AIService aiService;
    private final AIProvider aiProvider;
    private final McpAiBridgeService mcpAiBridgeService;
    private final String providerName;
    private final String modelName;

    public AIController(
            AIService aiService,
            AIProvider aiProvider,
            McpAiBridgeService mcpAiBridgeService,
            @Value("${app.ai.provider:ollama}") String providerName,
            @Value("${app.ai.ollama.model:qwen2.5:1.5b}") String modelName) {
        this.aiService = aiService;
        this.aiProvider = aiProvider;
        this.mcpAiBridgeService = mcpAiBridgeService;
        this.providerName = providerName;
        this.modelName = modelName;
    }

    @GetMapping("/status")
    @Operation(summary = "Get active AI provider and model connection status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(Map.of(
                "provider", "ollama".equalsIgnoreCase(providerName) ? "Ollama Local Gateway" : providerName,
                "model", modelName,
                "connected", aiProvider.isAvailable()));
    }

    @PostMapping("/task-suggestions")
    @Operation(summary = "Generate AI category, priority, complexity, effort, and due-date suggestions")
    public ResponseEntity<TaskSuggestionResponse> suggestTask(@Valid @RequestBody TaskSuggestionRequest request) {
        return ResponseEntity.ok(aiService.suggestTask(request));
    }

    @PostMapping("/task-summary")
    @Operation(summary = "Generate structured AI summary for an accessible task")
    public ResponseEntity<TaskSummaryResponse> summarizeTask(
            @Valid @RequestBody TaskSummaryRequest request,
            @CurrentUser User currentUser) {
        return ResponseEntity.ok(aiService.summarizeTask(request, currentUser));
    }

    @PostMapping("/task-search")
    @Operation(summary = "Search tasks using natural language translated into validated JPA filters")
    public ResponseEntity<NaturalLanguageSearchResponse> searchTasks(
            @Valid @RequestBody NaturalLanguageSearchRequest request,
            @CurrentUser User currentUser) {
        return ResponseEntity.ok(aiService.searchTasks(request, currentUser));
    }

    @PostMapping("/mcp-query")
    @Operation(summary = "Invoke MCP tools (searchTasks / getTaskDetails) via the local AI model")
    public ResponseEntity<McpQueryResponse> mcpQuery(@Valid @RequestBody McpQueryRequest request) {
        return ResponseEntity.ok(mcpAiBridgeService.executeMcpAssistedQuery(request));
    }
}
