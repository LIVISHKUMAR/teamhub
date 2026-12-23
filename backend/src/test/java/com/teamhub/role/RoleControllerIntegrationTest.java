package com.teamhub.role;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.auth.AuthResponse;
import com.teamhub.auth.RefreshTokenRepository;
import com.teamhub.auth.RegisterRequest;
import com.teamhub.security.JwtTokenProvider;
import com.teamhub.task.TaskRepository;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private RoleRepository roleRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private TaskRepository taskRepository;
    @Autowired
    private RefreshTokenRepository refreshTokenRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    private String adminToken;

    @BeforeEach
    void setUp() {
        taskRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();

        RoleEntity adminRole = roleRepository.findByNameIgnoreCase("ADMIN").orElseThrow();
        User admin = new User();
        admin.setFullName("Admin");
        admin.setEmail("admin-rbac@teamhub.local");
        admin.setPasswordHash(passwordEncoder.encode("Password123!"));
        admin.setRole(adminRole);
        admin.setActive(true);
        admin = userRepository.save(admin);

        adminToken = jwtTokenProvider.generateToken(admin.getId(), admin.getEmail(), admin.getRoleName());
    }

    @Test
    void createCustomRoleAndSetAsDefault_assignsDynamicRoleOnRegistration() throws Exception {
        CreateRoleRequest createReq = new CreateRoleRequest(
            "QA_LEAD",
            "Quality Assurance Lead",
            true,
            Set.of("TASK_VIEW_ALL", "TASK_CREATE", "AI_USE")
        );

        mockMvc.perform(post("/api/roles")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(createReq)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("QA_LEAD"))
            .andExpect(jsonPath("$.isDefault").value(true));

        // New registration automatically receives QA_LEAD as the dynamic default role
        RegisterRequest reg = new RegisterRequest("QA User", "qa@teamhub.local", "Password123!");
        String regBody = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.role").value("QA_LEAD"))
            .andReturn().getResponse().getContentAsString();

        AuthResponse auth = objectMapper.readValue(regBody, AuthResponse.class);
        assertThat(auth.user().permissions()).containsExactlyInAnyOrder("TASK_VIEW_ALL", "TASK_CREATE", "AI_USE");

        // Restore USER as default so other tests remain consistent
        RoleEntity userRole = roleRepository.findByNameIgnoreCase("USER").orElseThrow();
        UpdateRoleRequest restoreReq = new UpdateRoleRequest(null, true, null);
        mockMvc.perform(put("/api/roles/" + userRole.getId())
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(restoreReq)))
            .andExpect(status().isOk());
    }
}
