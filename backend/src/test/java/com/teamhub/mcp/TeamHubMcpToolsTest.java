package com.teamhub.mcp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.common.PagedResponse;
import com.teamhub.common.ResourceNotFoundException;
import com.teamhub.role.RoleEntity;
import com.teamhub.security.TeamHubUserDetails;
import com.teamhub.task.*;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import io.modelcontextprotocol.spec.McpSchema.CallToolResult;
import io.modelcontextprotocol.spec.McpSchema.TextContent;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TeamHubMcpToolsTest {

    @Mock
    private TaskService taskService;
    @Mock
    private UserRepository userRepository;

    private TeamHubMcpTools mcpTools;
    private User user;

    @BeforeEach
    void setUp() {
        mcpTools = new TeamHubMcpTools(taskService, userRepository, new ObjectMapper().findAndRegisterModules());
        user = new User();
        user.setId(UUID.randomUUID());
        user.setFullName("Alex Rivera");
        user.setEmail("alex@teamhub.local");
        RoleEntity userRole = new RoleEntity();
        userRole.setName("USER");
        user.setRole(userRole);
        user.setActive(true);

        TeamHubUserDetails details = new TeamHubUserDetails(user);
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities())
        );
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void searchTasks_returnsStructuredTaskList() {
        TaskDto dto = new TaskDto(
            UUID.randomUUID(),
            "Fix Auth Bug",
            "Details",
            null,
            new TaskUserSummaryDto(user.getId(), user.getFullName(), user.getEmail()),
            "Security",
            Priority.HIGH,
            TaskStatus.OPEN,
            null,
            Instant.now(),
            Instant.now()
        );
        when(taskService.searchTasks(eq(user), eq("Auth"), eq(TaskStatus.OPEN), eq(Priority.HIGH), isNull(), eq(false), eq(0), eq(25), eq("dueDate"), eq("ASC")))
            .thenReturn(new PagedResponse<>(List.of(dto), 0, 25, 1, 1, true, true));

        CallToolResult result = mcpTools.handleSearchTasks(Map.of(
            "keyword", "Auth",
            "status", "OPEN",
            "priority", "HIGH"
        ));

        assertThat(result.isError()).isFalse();
        String text = ((TextContent) result.content().get(0)).text();
        assertThat(text).contains("Fix Auth Bug");
    }

    @Test
    void getTaskDetails_withValidAndInvalidIds_handlesCorrectly() {
        UUID taskId = UUID.randomUUID();
        TaskDto dto = new TaskDto(
            taskId, "Task 1", "Desc", null,
            new TaskUserSummaryDto(user.getId(), user.getFullName(), user.getEmail()),
            "Bug", Priority.MEDIUM, TaskStatus.OPEN, null, Instant.now(), Instant.now()
        );
        when(taskService.getTaskById(taskId, user)).thenReturn(dto);

        CallToolResult okResult = mcpTools.handleGetTaskDetails(Map.of("taskId", taskId.toString()));
        assertThat(okResult.isError()).isFalse();
        assertThat(((TextContent) okResult.content().get(0)).text()).contains("Task 1");

        CallToolResult invalidUuidResult = mcpTools.handleGetTaskDetails(Map.of("taskId", "not-a-uuid"));
        assertThat(invalidUuidResult.isError()).isTrue();

        UUID missingId = UUID.randomUUID();
        when(taskService.getTaskById(missingId, user)).thenThrow(new ResourceNotFoundException("Task not found"));
        CallToolResult missingResult = mcpTools.handleGetTaskDetails(Map.of("taskId", missingId.toString()));
        assertThat(missingResult.isError()).isTrue();
    }

    @Test
    void mcpTools_whenUnauthenticated_returnError() {
        SecurityContextHolder.clearContext();
        CallToolResult result = mcpTools.handleSearchTasks(Map.of());
        assertThat(result.isError()).isTrue();
        assertThat(((TextContent) result.content().get(0)).text()).contains("Unauthorized");
    }
}
