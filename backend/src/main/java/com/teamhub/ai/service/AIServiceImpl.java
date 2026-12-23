package com.teamhub.ai.service;

import com.teamhub.ai.dto.*;
import com.teamhub.ai.exception.AIProviderException;
import com.teamhub.ai.parser.AIResponseParser;
import com.teamhub.ai.prompt.PromptTemplateService;
import com.teamhub.ai.provider.AIProvider;
import com.teamhub.task.*;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AIServiceImpl implements AIService {

    private static final Logger log = LoggerFactory.getLogger(AIServiceImpl.class);

    private final AIProvider aiProvider;
    private final PromptTemplateService promptTemplateService;
    private final AIResponseParser responseParser;
    private final TaskService taskService;
    private final TaskRepository taskRepository;
    private final TaskMapper taskMapper;
    private final UserRepository userRepository;

    public AIServiceImpl(
            AIProvider aiProvider,
            PromptTemplateService promptTemplateService,
            AIResponseParser responseParser,
            TaskService taskService,
            TaskRepository taskRepository,
            TaskMapper taskMapper,
            UserRepository userRepository) {
        this.aiProvider = aiProvider;
        this.promptTemplateService = promptTemplateService;
        this.responseParser = responseParser;
        this.taskService = taskService;
        this.taskRepository = taskRepository;
        this.taskMapper = taskMapper;
        this.userRepository = userRepository;
    }

    @Override
    public TaskSuggestionResponse suggestTask(TaskSuggestionRequest request) {
        String prompt = promptTemplateService.render("task-classification.prompt", Map.of(
            "TITLE", request.title(),
            "DESCRIPTION", request.description() != null ? request.description() : ""
        ));

        try {
            String raw = aiProvider.generateResponse(prompt);
            return responseParser.parseTaskSuggestion(raw);
        } catch (AIProviderException ex) {
            log.warn("Task suggestion fallback triggered: {}", ex.getMessage());
            return TaskSuggestionResponse.unavailable(
                "AI assistant is currently unavailable (" + ex.getMessage() + "). Please fill in the fields manually."
            );
        }
    }

    @Override
    @Transactional(readOnly = true)
    public TaskSummaryResponse summarizeTask(TaskSummaryRequest request, User currentUser) {
        TaskDto task = taskService.getTaskById(request.taskId(), currentUser);

        String prompt = promptTemplateService.render("task-summary.prompt", Map.of(
            "TITLE", task.title(),
            "DESCRIPTION", task.description() != null ? task.description() : "No description",
            "CATEGORY", task.category() != null ? task.category() : "General",
            "PRIORITY", task.priority().name(),
            "STATUS", task.status().name(),
            "DUE_DATE", task.dueDate() != null ? task.dueDate().toString() : "None",
            "ASSIGNED_TO", task.assignedTo() != null ? task.assignedTo().fullName() : "Unassigned"
        ));

        try {
            String raw = aiProvider.generateResponse(prompt);
            return responseParser.parseTaskSummary(raw);
        } catch (AIProviderException ex) {
            log.warn("Task summary fallback triggered: {}", ex.getMessage());
            return TaskSummaryResponse.unavailable(
                "AI summary is currently unavailable (" + ex.getMessage() + ")."
            );
        }
    }

    @Override
    @Transactional(readOnly = true)
    public NaturalLanguageSearchResponse searchTasks(NaturalLanguageSearchRequest request, User currentUser) {
        String prompt = promptTemplateService.render("natural-language-search.prompt", Map.of(
            "QUERY", request.query()
        ));

        try {
            String raw = aiProvider.generateResponse(prompt);
            AIResponseParser.ParsedSearchOutput parsed = responseParser.parseNaturalLanguageSearch(raw);

            if ("GENERAL_CHAT".equals(parsed.intent())) {
                return new NaturalLanguageSearchResponse(
                    true,
                    request.query(),
                    null,
                    List.of(),
                    parsed.explanation(),
                    "GENERAL_CHAT"
                );
            }

            InterpretedFilterDto filter = parsed.filter();

            UUID resolvedAssigneeId = resolveAssigneeId(filter.assignedUser());
            if (StringUtils.hasText(filter.assignedUser()) && resolvedAssigneeId == null) {
                return new NaturalLanguageSearchResponse(
                    true,
                    request.query(),
                    filter,
                    List.of(),
                    parsed.explanation() + " (No active user matched '" + filter.assignedUser() + "'.)",
                    "TASK_SEARCH"
                );
            }

            List<TaskDto> tasks = executeSafeQuery(currentUser, filter, resolvedAssigneeId);
            return new NaturalLanguageSearchResponse(
                true, request.query(), filter, tasks, parsed.explanation(), "TASK_SEARCH"
            );
        } catch (AIProviderException ex) {
            log.warn("Natural-language search fallback triggered: {}", ex.getMessage());
            InterpretedFilterDto fallbackFilter = new InterpretedFilterDto(
                null, null, null, null, false, "dueDate", "ASC"
            );
            List<TaskDto> fallbackTasks = executeSafeQuery(currentUser, fallbackFilter, null);
            return new NaturalLanguageSearchResponse(
                false,
                request.query(),
                fallbackFilter,
                fallbackTasks,
                "AI provider is unavailable. Showing accessible tasks sorted by earliest due date as a safe fallback."
            );
        }
    }

    private UUID resolveAssigneeId(String assignedUser) {
        if (!StringUtils.hasText(assignedUser)) {
            return null;
        }
        return userRepository.findByFullNameContainingIgnoreCaseAndActiveTrue(assignedUser.trim())
            .stream()
            .findFirst()
            .map(User::getId)
            .orElse(null);
    }

    private List<TaskDto> executeSafeQuery(User currentUser, InterpretedFilterDto filter, UUID resolvedAssigneeId) {
        Sort.Direction direction = "ASC".equalsIgnoreCase(filter.sortDirection())
            ? Sort.Direction.ASC
            : Sort.Direction.DESC;
        String sortBy = StringUtils.hasText(filter.sortBy()) ? filter.sortBy() : "dueDate";

        Specification<Task> spec = TaskSpecifications.buildFilter(
            currentUser,
            filter.keyword(),
            filter.status(),
            filter.priority(),
            resolvedAssigneeId,
            filter.overdueOnly(),
            Instant.now()
        );

        return taskRepository.findAll(
            spec,
            PageRequest.of(0, 25, Sort.by(direction, sortBy))
        ).getContent().stream().map(taskMapper::toDto).toList();
    }
}
