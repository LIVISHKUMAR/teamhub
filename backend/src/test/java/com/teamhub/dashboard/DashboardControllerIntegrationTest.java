package com.teamhub.dashboard;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.auth.AuthResponse;
import com.teamhub.auth.RefreshTokenRepository;
import com.teamhub.auth.RegisterRequest;
import com.teamhub.task.CreateTaskRequest;
import com.teamhub.task.Priority;
import com.teamhub.task.TaskRepository;
import com.teamhub.task.TaskStatus;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DashboardControllerIntegrationTest {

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

    @BeforeEach
    void cleanDb() {
        taskRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void dashboardEndpoints_returnAccurateDatabaseCounts() throws Exception {
        RegisterRequest req = new RegisterRequest("Dash User", "dash@teamhub.local", "Password123!");
        String authBody = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andReturn().getResponse().getContentAsString();
        String token = objectMapper.readValue(authBody, AuthResponse.class).accessToken();

        CreateTaskRequest openTask = new CreateTaskRequest(
            "Open Task", "Desc", null, "Feature", Priority.HIGH, TaskStatus.OPEN, Instant.now().plus(2, ChronoUnit.DAYS)
        );
        CreateTaskRequest doneTask = new CreateTaskRequest(
            "Done Task", "Desc", null, "Bug", Priority.LOW, TaskStatus.COMPLETED, Instant.now().plus(2, ChronoUnit.DAYS)
        );

        mockMvc.perform(post("/api/tasks")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(openTask)))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/tasks")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(doneTask)))
            .andExpect(status().isCreated());

        mockMvc.perform(get("/api/dashboard/summary")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalTasks").value(2))
            .andExpect(jsonPath("$.openTasks").value(1))
            .andExpect(jsonPath("$.completedTasks").value(1));

        mockMvc.perform(get("/api/dashboard/priority-distribution")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(4));

        mockMvc.perform(get("/api/dashboard/status-distribution")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(3));
    }
}
