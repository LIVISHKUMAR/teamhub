package com.teamhub.ai.parser;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.ai.dto.Complexity;
import com.teamhub.ai.dto.InterpretedFilterDto;
import com.teamhub.ai.dto.TaskSuggestionResponse;
import com.teamhub.ai.dto.TaskSummaryResponse;
import com.teamhub.ai.exception.AIProviderException;
import com.teamhub.task.Priority;
import com.teamhub.task.TaskStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
public class AIResponseParser {

    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
        "Performance", "Security", "Bug", "Feature", "Infrastructure",
        "Documentation", "Testing", "Refactoring", "Support", "General"
    );

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
        "createdAt", "dueDate", "priority", "status"
    );

    private final ObjectMapper objectMapper;

    public AIResponseParser(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public TaskSuggestionResponse parseTaskSuggestion(String rawResponse) {
        JsonNode node = parseJson(rawResponse);

        String rawCategory = limitText(textOrNull(node, "category"), 100);
        String category = !StringUtils.hasText(rawCategory)
            ? "General"
            : ALLOWED_CATEGORIES.stream()
                .filter(c -> c.equalsIgnoreCase(rawCategory))
                .findFirst()
                .orElse("General");

        Priority priority = parseEnumRequired(textOrNull(node, "priority"), Priority.class, "priority");
        Complexity complexity = parseEnumRequired(textOrNull(node, "complexity"), Complexity.class, "complexity");
        String estimatedEffort = limitText(textOrNull(node, "estimatedEffort"), 100);
        String dueDateRange = limitText(textOrNull(node, "suggestedDueDateRange"), 120);
        String reasoning = limitText(textOrNull(node, "reasoning"), 500);

        if (!StringUtils.hasText(estimatedEffort) || !StringUtils.hasText(reasoning)) {
            throw new AIProviderException("AI suggestion response is missing required fields");
        }

        return new TaskSuggestionResponse(
            true,
            null,
            category,
            priority,
            complexity,
            estimatedEffort,
            StringUtils.hasText(dueDateRange) ? dueDateRange : "Within 1 week",
            reasoning
        );
    }

    public TaskSummaryResponse parseTaskSummary(String rawResponse) {
        JsonNode node = parseJson(rawResponse);

        String what = limitText(textOrNull(node, "whatNeedsToBeDone"), 1000);
        String why = limitText(textOrNull(node, "whyRequired"), 1000);
        String outcome = limitText(textOrNull(node, "expectedOutcome"), 1000);

        List<String> activities = new ArrayList<>();
        JsonNode activitiesNode = node.get("importantActivities");
        if (activitiesNode != null && activitiesNode.isArray()) {
            for (JsonNode item : activitiesNode) {
                if (item.isTextual() && StringUtils.hasText(item.asText()) && activities.size() < 8) {
                    activities.add(limitText(item.asText(), 300));
                }
            }
        }

        if (!StringUtils.hasText(what) || !StringUtils.hasText(outcome)) {
            throw new AIProviderException("AI summary response is missing required fields");
        }

        return new TaskSummaryResponse(
            true,
            null,
            what,
            StringUtils.hasText(why) ? why : "Required to fulfill the task objectives.",
            activities,
            outcome
        );
    }

    public ParsedSearchOutput parseNaturalLanguageSearch(String rawResponse) {
        JsonNode node = parseJson(rawResponse);

        String rawIntent = textOrNull(node, "intent");
        String intent = "GENERAL_CHAT".equalsIgnoreCase(rawIntent) ? "GENERAL_CHAT" : "TASK_SEARCH";

        String keyword = limitText(textOrNull(node, "keyword"), 100);
        TaskStatus status = parseEnumOptional(textOrNull(node, "status"), TaskStatus.class, "status");
        Priority priority = parseEnumOptional(textOrNull(node, "priority"), Priority.class, "priority");
        String assignedUser = limitText(textOrNull(node, "assignedUser"), 100);
        boolean overdueOnly = node.has("overdueOnly") && node.get("overdueOnly").asBoolean(false);

        String rawSortBy = textOrNull(node, "sortBy");
        String sortBy = (rawSortBy != null && ALLOWED_SORT_FIELDS.contains(rawSortBy)) ? rawSortBy : "dueDate";

        String rawDir = textOrNull(node, "sortDirection");
        String sortDirection = "ASC".equalsIgnoreCase(rawDir) ? "ASC" : "DESC";

        String explanation = limitText(textOrNull(node, "explanation"), 1500);
        if (!StringUtils.hasText(explanation)) {
            explanation = "GENERAL_CHAT".equals(intent)
                ? "I'm TeamHub AI! Ask me about your tasks, priorities, or general project management."
                : "Filtered tasks based on your natural-language query.";
        }

        InterpretedFilterDto filter = new InterpretedFilterDto(
            keyword, status, priority, assignedUser, overdueOnly, sortBy, sortDirection
        );
        return new ParsedSearchOutput(intent, filter, explanation);
    }

    public record ParsedSearchOutput(String intent, InterpretedFilterDto filter, String explanation) {
    }

    private JsonNode parseJson(String rawResponse) {
        if (!StringUtils.hasText(rawResponse)) {
            throw new AIProviderException("AI provider returned an empty response");
        }
        String cleaned = stripCodeFences(rawResponse.trim());
        try {
            JsonNode node = objectMapper.readTree(cleaned);
            if (!node.isObject()) {
                throw new AIProviderException("AI response was not a JSON object");
            }
            return node;
        } catch (JsonProcessingException ex) {
            throw new AIProviderException("AI provider returned invalid JSON", ex);
        }
    }

    private String stripCodeFences(String text) {
        if (text.startsWith("```")) {
            int firstNewline = text.indexOf('\n');
            int lastFence = text.lastIndexOf("```");
            if (firstNewline > 0 && lastFence > firstNewline) {
                return text.substring(firstNewline + 1, lastFence).trim();
            }
        }
        return text;
    }

    private String textOrNull(JsonNode node, String field) {
        JsonNode child = node.get(field);
        if (child == null || child.isNull()) {
            return null;
        }
        String val = child.asText();
        return StringUtils.hasText(val) && !"null".equalsIgnoreCase(val.trim()) ? val.trim() : null;
    }

    private <E extends Enum<E>> E parseEnumRequired(String value, Class<E> enumType, String fieldName) {
        if (!StringUtils.hasText(value)) {
            throw new AIProviderException("AI response missing required enum field: " + fieldName);
        }
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new AIProviderException("AI returned unsupported " + fieldName + " value: " + value);
        }
    }

    private <E extends Enum<E>> E parseEnumOptional(String value, Class<E> enumType, String fieldName) {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new AIProviderException("AI returned unsupported " + fieldName + " value: " + value);
        }
    }

    private String limitText(String text, int maxLen) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
