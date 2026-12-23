package com.teamhub.task;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.auth.AuthResponse;
import com.teamhub.auth.RefreshTokenRepository;
import com.teamhub.auth.RegisterRequest;
import com.teamhub.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TaskControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserRepository userRepository;

    private String userAToken;
    private String userAId;
    private String userBToken;

    @BeforeEach
    void setup() throws Exception {
        taskRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();

        AuthResponse authA = registerUser("User One", "user1@teamhub.local");
        userAToken = authA.accessToken();
        userAId = authA.user().id().toString();

        AuthResponse authB = registerUser("User Two", "user2@teamhub.local");
        userBToken = authB.accessToken();
    }

    private AuthResponse registerUser(String name, String email) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, "Password123!");
        String body = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readValue(body, AuthResponse.class);
    }

    @Test
    void crudSearchFilterPaginationAndAuthorization_workCorrectly() throws Exception {
        Instant futureDue = Instant.now().plus(3, ChronoUnit.DAYS);
        CreateTaskRequest createReq = new CreateTaskRequest(
            "Optimize SQL Queries",
            "Improve dashboard query latency",
            java.util.UUID.fromString(userAId),
            "Performance",
            Priority.HIGH,
            TaskStatus.OPEN,
            futureDue
        );

        String createdJson = mockMvc.perform(post("/api/tasks")
                .header("Authorization", "Bearer " + userAToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(createReq)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Optimize SQL Queries"))
            .andExpect(jsonPath("$.priority").value("HIGH"))
            .andReturn().getResponse().getContentAsString();

        String taskId = objectMapper.readTree(createdJson).get("id").asText();

        // Retrieve task
        mockMvc.perform(get("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + userAToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(taskId));

        // User B cannot access User A's private task (IDOR protection)
        mockMvc.perform(get("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + userBToken))
            .andExpect(status().isForbidden());

        // Search + filter + pagination
        mockMvc.perform(get("/api/tasks")
                .header("Authorization", "Bearer " + userAToken)
                .param("keyword", "SQL")
                .param("status", "OPEN")
                .param("priority", "HIGH")
                .param("assignedTo", userAId)
                .param("page", "0")
                .param("size", "5"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.content[0].title").value("Optimize SQL Queries"));

        // Update task
        UpdateTaskRequest updateReq = new UpdateTaskRequest(
            "Optimize SQL Queries Updated",
            "Completed optimization",
            java.util.UUID.fromString(userAId),
            "Performance",
            Priority.CRITICAL,
            TaskStatus.COMPLETED,
            futureDue
        );
        mockMvc.perform(put("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + userAToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(updateReq)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("COMPLETED"))
            .andExpect(jsonPath("$.priority").value("CRITICAL"));

        // Delete task
        mockMvc.perform(delete("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + userAToken))
            .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + userAToken))
            .andExpect(status().isNotFound());
    }

    @Test
    void invalidTaskInputAndPastDueDateAndInvalidUuid_return400() throws Exception {
        CreateTaskRequest blankTitle = new CreateTaskRequest(
            "   ",
            "Desc",
            null,
            "Bug",
            Priority.LOW,
            TaskStatus.OPEN,
            Instant.now().plus(1, ChronoUnit.DAYS)
        );
        mockMvc.perform(post("/api/tasks")
                .header("Authorization", "Bearer " + userAToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(blankTitle)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.validationErrors.title").exists());

        CreateTaskRequest pastDue = new CreateTaskRequest(
            "Valid Title",
            "Desc",
            null,
            "Bug",
            Priority.LOW,
            TaskStatus.OPEN,
            Instant.now().minus(2, ChronoUnit.DAYS)
        );
        mockMvc.perform(post("/api/tasks")
                .header("Authorization", "Bearer " + userAToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(pastDue)))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/tasks/not-a-valid-uuid")
                .header("Authorization", "Bearer " + userAToken))
            .andExpect(status().isBadRequest());
    }
}
