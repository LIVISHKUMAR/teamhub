package com.teamhub.mcp;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.common.PagedResponse;
import com.teamhub.security.TeamHubUserDetails;
import com.teamhub.task.Priority;
import com.teamhub.task.TaskDto;
import com.teamhub.task.TaskService;
import com.teamhub.task.TaskStatus;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import io.modelcontextprotocol.server.McpServerFeatures.SyncToolSpecification;
import io.modelcontextprotocol.spec.McpSchema.CallToolResult;
import io.modelcontextprotocol.spec.McpSchema.TextContent;
import io.modelcontextprotocol.spec.McpSchema.Tool;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
public class TeamHubMcpTools {

    private static final String SEARCH_TASKS_SCHEMA = """
        {
          "type": "object",
          "properties": {
            "keyword": { "type": "string", "description": "Optional search keyword for title or description" },
            "status": { "type": "string", "enum": ["OPEN", "IN_PROGRESS", "COMPLETED"], "description": "Optional task status filter" },
            "priority": { "type": "string", "enum": ["LOW", "MEDIUM", "HIGH", "CRITICAL"], "description": "Optional priority filter" },
            "assignedUser": { "type": "string", "description": "Optional assignee full name or partial name" }
          },
          "additionalProperties": false
        }
        """;

    private static final String GET_TASK_DETAILS_SCHEMA = """
        {
          "type": "object",
          "properties": {
            "taskId": { "type": "string", "description": "UUID of the task to retrieve" }
          },
          "required": ["taskId"],
          "additionalProperties": false
        }
        """;

    private final TaskService taskService;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public TeamHubMcpTools(
            TaskService taskService,
            UserRepository userRepository,
            ObjectMapper objectMapper) {
        this.taskService = taskService;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    public SyncToolSpecification searchTasksSpec() {
        Tool tool = new Tool(
            "searchTasks",
            "Search accessible TeamHub tasks using optional keyword, status, priority, and assignedUser filters.",
            SEARCH_TASKS_SCHEMA
        );
        return new SyncToolSpecification(tool, (exchange, arguments) -> handleSearchTasks(arguments));
    }

    public SyncToolSpecification getTaskDetailsSpec() {
        Tool tool = new Tool(
            "getTaskDetails",
            "Retrieve complete accessible task details by taskId (UUID).",
            GET_TASK_DETAILS_SCHEMA
        );
        return new SyncToolSpecification(tool, (exchange, arguments) -> handleGetTaskDetails(arguments));
    }

    public CallToolResult handleSearchTasks(Map<String, Object> arguments) {
        User currentUser = resolveAuthenticatedUser();
        if (currentUser == null) {
            return errorResult("Unauthorized: authentication is required to invoke searchTasks");
        }

        try {
            String keyword = stringArg(arguments, "keyword");
            TaskStatus status = parseEnumArg(stringArg(arguments, "status"), TaskStatus.class, "status");
            Priority priority = parseEnumArg(stringArg(arguments, "priority"), Priority.class, "priority");
            String assignedUser = stringArg(arguments, "assignedUser");

            UUID assignedToId = null;
            if (StringUtils.hasText(assignedUser)) {
                assignedToId = userRepository.findByFullNameContainingIgnoreCaseAndActiveTrue(assignedUser.trim())
                    .stream()
                    .findFirst()
                    .map(User::getId)
                    .orElse(null);
                if (assignedToId == null) {
                    return jsonResult(List.of());
                }
            }

            PagedResponse<TaskDto> result = taskService.searchTasks(
                currentUser, keyword, status, priority, assignedToId, false, 0, 25, "dueDate", "ASC"
            );
            return jsonResult(result.content());
        } catch (IllegalArgumentException ex) {
            return errorResult("Invalid tool argument: " + ex.getMessage());
        } catch (Exception ex) {
            return errorResult("Failed to execute searchTasks: " + ex.getMessage());
        }
    }

    public CallToolResult handleGetTaskDetails(Map<String, Object> arguments) {
        User currentUser = resolveAuthenticatedUser();
        if (currentUser == null) {
            return errorResult("Unauthorized: authentication is required to invoke getTaskDetails");
        }

        String rawTaskId = stringArg(arguments, "taskId");
        if (!StringUtils.hasText(rawTaskId)) {
            return errorResult("Invalid argument: taskId is required");
        }

        UUID taskId;
        try {
            taskId = UUID.fromString(rawTaskId.trim());
        } catch (IllegalArgumentException ex) {
            return errorResult("Invalid argument: taskId must be a valid UUID");
        }

        try {
            TaskDto task = taskService.getTaskById(taskId, currentUser);
            return jsonResult(task);
        } catch (Exception ex) {
            return errorResult(ex.getMessage() != null ? ex.getMessage() : "Task not accessible or not found");
        }
    }

    private User resolveAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }
        if (auth.getPrincipal() instanceof TeamHubUserDetails details) {
            return details.getUser();
        }
        return null;
    }

    private String stringArg(Map<String, Object> arguments, String key) {
        if (arguments == null || !arguments.containsKey(key) || arguments.get(key) == null) {
            return null;
        }
        String value = String.valueOf(arguments.get(key)).trim();
        return value.isEmpty() ? null : value;
    }

    private <E extends Enum<E>> E parseEnumArg(String raw, Class<E> enumClass, String name) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        try {
            return Enum.valueOf(enumClass, raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Unsupported " + name + ": " + raw);
        }
    }

    private CallToolResult jsonResult(Object payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            return new CallToolResult(List.of(new TextContent(json)), false);
        } catch (JsonProcessingException ex) {
            return errorResult("Failed to serialize MCP tool response");
        }
    }

    private CallToolResult errorResult(String message) {
        return new CallToolResult(List.of(new TextContent(message)), true);
    }
}
