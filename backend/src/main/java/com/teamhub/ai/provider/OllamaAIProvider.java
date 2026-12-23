package com.teamhub.ai.provider;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamhub.ai.exception.AIProviderException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "ollama", matchIfMissing = true)
public class OllamaAIProvider implements AIProvider {

    private static final Logger log = LoggerFactory.getLogger(OllamaAIProvider.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String model;
    private final double temperature;
    private final int maxTokens;
    private final int numCtx;
    private final int numThreads;
    private final String keepAlive;

    public OllamaAIProvider(
            ObjectMapper objectMapper,
            @Value("${app.ai.ollama.base-url:http://localhost:11434}") String baseUrl,
            @Value("${app.ai.ollama.model:qwen2.5:1.5b}") String model,
            @Value("${app.ai.ollama.timeout-seconds:60}") int timeoutSeconds,
            @Value("${app.ai.ollama.temperature:0.2}") double temperature,
            @Value("${app.ai.ollama.max-tokens:512}") int maxTokens,
            @Value("${app.ai.ollama.num-ctx:2048}") int numCtx,
            @Value("${app.ai.ollama.num-threads:4}") int numThreads,
            @Value("${app.ai.ollama.keep-alive:10m}") String keepAlive) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(Math.max(5, timeoutSeconds)));

        this.restClient = RestClient.builder()
            .baseUrl(baseUrl)
            .requestFactory(factory)
            .build();
        this.objectMapper = objectMapper;
        this.model = model;
        this.temperature = temperature;
        this.maxTokens = maxTokens;
        this.numCtx = numCtx;
        this.numThreads = numThreads;
        this.keepAlive = keepAlive;
    }

    @Override
    public String generateResponse(String prompt) {
        Map<String, Object> body = Map.of(
            "model", model,
            "prompt", prompt,
            "stream", false,
            "format", "json",
            "keep_alive", keepAlive,
            "options", Map.of(
                "temperature", temperature,
                "num_predict", maxTokens,
                "num_ctx", numCtx,
                "num_thread", numThreads
            )
        );

        try {
            String rawBody = restClient.post()
                .uri("/api/generate")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

            if (!StringUtils.hasText(rawBody)) {
                throw new AIProviderException("Ollama returned an empty response");
            }
            OllamaGenerateResponse response = objectMapper.readValue(rawBody, OllamaGenerateResponse.class);
            if (response == null || !StringUtils.hasText(response.response())) {
                throw new AIProviderException("Ollama returned an empty response");
            }
            return response.response().trim();
        } catch (JsonProcessingException ex) {
            log.warn("Failed to parse Ollama envelope JSON: {}", ex.getMessage());
            throw new AIProviderException("Local AI provider (Ollama) returned an unreadable response", ex);
        } catch (RestClientException ex) {
            log.warn("Ollama API request failed: {}", ex.getMessage());
            throw new AIProviderException("Local AI provider (Ollama) is unavailable or timed out", ex);
        }
    }

    @Override
    public boolean isAvailable() {
        try {
            restClient.get()
                .uri("/api/tags")
                .retrieve()
                .toBodilessEntity();
            return true;
        } catch (RestClientException ex) {
            return false;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record OllamaGenerateResponse(String response, boolean done) {
    }
}
