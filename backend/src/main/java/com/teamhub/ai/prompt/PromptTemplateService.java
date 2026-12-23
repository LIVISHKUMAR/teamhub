package com.teamhub.ai.prompt;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PromptTemplateService {

    private final Map<String, String> cache = new ConcurrentHashMap<>();

    public String render(String templateName, Map<String, String> variables) {
        String template = cache.computeIfAbsent(templateName, this::loadTemplate);
        String rendered = template;
        for (Map.Entry<String, String> entry : variables.entrySet()) {
            String safeValue = sanitizeUntrustedInput(entry.getValue());
            rendered = rendered.replace("{{" + entry.getKey() + "}}", safeValue);
        }
        return rendered;
    }

    private String loadTemplate(String templateName) {
        ClassPathResource resource = new ClassPathResource("prompts/" + templateName);
        try (var inputStream = resource.getInputStream()) {
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to load prompt template: " + templateName, ex);
        }
    }

    private String sanitizeUntrustedInput(String input) {
        if (input == null) {
            return "None";
        }
        return input
            .replace("</TASK_DATA>", "[removed]")
            .replace("</USER_QUERY>", "[removed]")
            .replace("<TASK_DATA>", "[removed]")
            .replace("<USER_QUERY>", "[removed]")
            .trim();
    }
}
