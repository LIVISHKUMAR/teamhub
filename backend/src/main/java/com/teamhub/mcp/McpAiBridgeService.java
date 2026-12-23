package com.teamhub.mcp;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.ai.exception.AIProviderException;
import com.teamhub.ai.provider.AIProvider;
import io.modelcontextprotocol.spec.McpSchema.CallToolResult;
import io.modelcontextprotocol.spec.McpSchema.TextContent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class McpAiBridgeService {

    private static final Logger log = LoggerFactory.getLogger(McpAiBridgeService.class);

    private final AIProvider aiProvider;
    private final TeamHubMcpTools mcpTools;
    private final ObjectMapper objectMapper;

    public McpAiBridgeService(AIProvider aiProvider, TeamHubMcpTools mcpTools, ObjectMapper objectMapper) {
        this.aiProvider = aiProvider;
        this.mcpTools = mcpTools;
        this.objectMapper = objectMapper;
    }

    public McpQueryResponse executeMcpAssistedQuery(McpQueryRequest request) {
        String toolSelectionPrompt = """
            You are an MCP tool router for TeamHub.
            Available MCP tools:
            1. searchTasks(keyword, status, priority, assignedUser)
               - status: OPEN | IN_PROGRESS | COMPLETED
               - priority: LOW | MEDIUM | HIGH | CRITICAL
            2. getTaskDetails(taskId)
               - taskId: UUID string

            Return ONLY valid JSON:
            {
              "tool": "searchTasks",
              "arguments": { "keyword": null, "status": null, "priority": null, "assignedUser": null }
            }

            User question: %s
            """.formatted(request.query().replace("\"", "'"));

        String selectedTool = "searchTasks";
        Map<String, Object> args = Map.of();

        try {
            String rawPlan = aiProvider.generateResponse(toolSelectionPrompt);
            JsonNode planNode = objectMapper.readTree(rawPlan);
            if (planNode.has("tool")) {
                String candidate = planNode.get("tool").asText("searchTasks");
                if ("getTaskDetails".equals(candidate) || "searchTasks".equals(candidate)) {
                    selectedTool = candidate;
                }
            }
            if (planNode.has("arguments") && planNode.get("arguments").isObject()) {
                args = objectMapper.convertValue(planNode.get("arguments"), new TypeReference<>() {});
            }
        } catch (Exception ex) {
            log.warn("MCP tool selection fallback to default searchTasks: {}", ex.getMessage());
            selectedTool = "searchTasks";
            args = Map.of();
        }

        CallToolResult toolResult = "getTaskDetails".equals(selectedTool)
            ? mcpTools.handleGetTaskDetails(args)
            : mcpTools.handleSearchTasks(args);

        String mcpRawOutput = extractText(toolResult);

        String answerPrompt = """
            Summarize the following MCP tool JSON output to answer the user's question concisely and accurately.
            Do NOT invent any tasks or fields not present in the MCP output.
            Return ONLY valid JSON: { "answer": "your concise answer" }

            User question: %s
            MCP tool (%s) output: %s
            """.formatted(request.query().replace("\"", "'"), selectedTool, limit(mcpRawOutput, 2500));

        try {
            String rawAnswer = aiProvider.generateResponse(answerPrompt);
            JsonNode ansNode = objectMapper.readTree(rawAnswer);
            String answer = ansNode.has("answer") ? ansNode.get("answer").asText() : rawAnswer;
            return new McpQueryResponse(true, request.query(), selectedTool, args, mcpRawOutput, answer);
        } catch (AIProviderException | com.fasterxml.jackson.core.JsonProcessingException ex) {
            return new McpQueryResponse(
                false,
                request.query(),
                selectedTool,
                args,
                mcpRawOutput,
                "MCP tool '" + selectedTool + "' returned live data, but AI summarization is temporarily unavailable."
            );
        }
    }

    private String extractText(CallToolResult result) {
        List<io.modelcontextprotocol.spec.McpSchema.Content> contents = result.content();
        if (contents == null || contents.isEmpty()) {
            return "[]";
        }
        if (contents.get(0) instanceof TextContent tc) {
            return tc.text();
        }
        return contents.get(0).toString();
    }

    private String limit(String s, int max) {
        return s.length() > max ? s.substring(0, max) : s;
    }
}
