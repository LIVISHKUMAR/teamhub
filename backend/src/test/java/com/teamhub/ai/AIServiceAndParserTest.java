package com.teamhub.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.ai.dto.*;
import com.teamhub.ai.exception.AIProviderException;
import com.teamhub.ai.parser.AIResponseParser;
import com.teamhub.ai.prompt.PromptTemplateService;
import com.teamhub.ai.provider.AIProvider;
import com.teamhub.ai.service.AIServiceImpl;
import com.teamhub.role.RoleEntity;
import com.teamhub.task.*;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AIServiceAndParserTest {

    @Mock
    private AIProvider aiProvider;
    @Mock
    private TaskService taskService;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private UserRepository userRepository;

    private AIResponseParser parser;
    private AIServiceImpl aiService;
    private User testUser;

    @BeforeEach
    void setUp() {
        parser = new AIResponseParser(new ObjectMapper());
        aiService = new AIServiceImpl(
            aiProvider,
            new PromptTemplateService(),
            parser,
            taskService,
            taskRepository,
            new TaskMapper(),
            userRepository
        );
        testUser = new User();
        testUser.setId(UUID.randomUUID());
        testUser.setFullName("Alex Rivera");
        testUser.setEmail("alex@teamhub.local");
        RoleEntity userRole = new RoleEntity();
        userRole.setName("USER");
        testUser.setRole(userRole);
    }

    @Test
    void suggestTask_whenProviderReturnsValidJson_returnsValidatedSuggestion() {
        when(aiProvider.generateResponse(any())).thenReturn("""
            {
              "category": "Performance",
              "priority": "HIGH",
              "complexity": "MEDIUM",
              "estimatedEffort": "2-3 days",
              "suggestedDueDateRange": "Within 3-5 working days",
              "reasoning": "Impacts dashboard responsiveness."
            }
            """);

        TaskSuggestionResponse res = aiService.suggestTask(
            new TaskSuggestionRequest("Slow dashboard", "Dashboard queries take 2 seconds.")
        );

        assertThat(res.aiAvailable()).isTrue();
        assertThat(res.category()).isEqualTo("Performance");
        assertThat(res.priority()).isEqualTo(Priority.HIGH);
        assertThat(res.complexity()).isEqualTo(Complexity.MEDIUM);
    }

    @Test
    void suggestTask_whenProviderFails_returnsHonestFallback() {
        when(aiProvider.generateResponse(any())).thenThrow(new AIProviderException("Connection refused"));

        TaskSuggestionResponse res = aiService.suggestTask(
            new TaskSuggestionRequest("Slow dashboard", "Queries are slow")
        );

        assertThat(res.aiAvailable()).isFalse();
        assertThat(res.message()).contains("unavailable");
        assertThat(res.priority()).isNull();
    }

    @Test
    void suggestTask_whenAiReturnsInvalidJsonOrUnsupportedEnum_triggersFallback() {
        when(aiProvider.generateResponse(any())).thenReturn("not valid json");
        TaskSuggestionResponse invalidJsonRes = aiService.suggestTask(
            new TaskSuggestionRequest("Task", "Desc")
        );
        assertThat(invalidJsonRes.aiAvailable()).isFalse();

        assertThatThrownBy(() -> parser.parseTaskSuggestion("""
            {"category":"Bug","priority":"ULTRA_URGENT","complexity":"HIGH","estimatedEffort":"1d","reasoning":"test"}
            """)).isInstanceOf(AIProviderException.class);
    }

    @Test
    void naturalLanguageSearch_validatesFiltersAndExecutesSafeJpaQuery() {
        when(aiProvider.generateResponse(any())).thenReturn("""
            {
              "keyword": "API",
              "status": "IN_PROGRESS",
              "priority": "HIGH",
              "assignedUser": null,
              "overdueOnly": false,
              "sortBy": "dueDate",
              "sortDirection": "ASC",
              "explanation": "Filtering for high-priority in-progress API tasks."
            }
            """);

        Task task = new Task();
        task.setId(UUID.randomUUID());
        task.setTitle("Optimize API");
        task.setCreatedBy(testUser);
        task.setPriority(Priority.HIGH);
        task.setStatus(TaskStatus.IN_PROGRESS);

        when(taskRepository.findAll(any(Specification.class), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(task)));

        NaturalLanguageSearchResponse res = aiService.searchTasks(
            new NaturalLanguageSearchRequest("Show high priority API tasks in progress"),
            testUser
        );

        assertThat(res.aiAvailable()).isTrue();
        assertThat(res.interpretation().priority()).isEqualTo(Priority.HIGH);
        assertThat(res.interpretation().status()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(res.tasks()).hasSize(1);
        assertThat(res.tasks().get(0).title()).isEqualTo("Optimize API");
    }

    @Test
    void naturalLanguageSearch_whitelistsSortFieldAndRejectsInvalidEnum() {
        assertThatThrownBy(() -> parser.parseNaturalLanguageSearch("""
            {"status":"HACKED_STATUS","sortBy":"drop_table"}
            """)).isInstanceOf(AIProviderException.class);

        AIResponseParser.ParsedSearchOutput parsed = parser.parseNaturalLanguageSearch("""
            {"keyword":"auth","status":null,"priority":"CRITICAL","assignedUser":null,"overdueOnly":true,"sortBy":"DROP TABLE","sortDirection":"ASC","explanation":"Overdue critical auth tasks."}
            """);
        assertThat(parsed.filter().sortBy()).isEqualTo("dueDate");
        assertThat(parsed.filter().overdueOnly()).isTrue();
    }
}
