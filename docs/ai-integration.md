# AI Integration Guide

## Provider & Model
- **Provider**: Local Ollama HTTP API (`POST /api/generate`, `GET /api/tags`)
- **Default Model**: `qwen2.5:1.5b` (optimized for CPU-only 4-core/8-thread execution with `num_ctx: 2048`, `num_thread: 4`, `num_predict: 512`, `keep_alive: 10m`)
- **Configuration**: `OLLAMA_BASE_URL`, `OLLAMA_TIMEOUT_SECONDS`, `OLLAMA_TEMPERATURE`, `OLLAMA_MAX_TOKENS`, `OLLAMA_NUM_CTX`, `OLLAMA_NUM_THREADS`, `OLLAMA_KEEP_ALIVE`

## Provider Abstraction & Extensibility
All LLM calls go through `com.teamhub.ai.provider.AIProvider`:
```java
public interface AIProvider {
    String generateResponse(String prompt);
    boolean isAvailable();
}
```
`OllamaAIProvider` is activated when `app.ai.provider=ollama`. To add OpenAI or another provider:
1. Implement `AIProvider` (e.g., `OpenAIProvider`) annotated with `@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openai")`.
2. Set `app.ai.provider=openai` in `application.yml` / `.env`.
3. `TaskService` and `TaskController` require zero changes.

## Prompt Templates
Stored in `backend/src/main/resources/prompts/`:
1. `task-classification.prompt` — Classifies title/description into allowed categories, priority, complexity, effort, due-date range, and reasoning.
2. `task-summary.prompt` — Summarizes actual database task fields into what needs to be done, why, activities, and expected outcome.
3. `natural-language-search.prompt` — Translates natural-language questions into a structured JSON filter object (`keyword`, `status`, `priority`, `assignedUser`, `overdueOnly`, `sortBy`, `sortDirection`, `explanation`).

All templates wrap user-supplied text in `<TASK_DATA>` or `<USER_QUERY>` delimiters and strip delimiter injection attempts in `PromptTemplateService`.

## Response Validation & Hallucination Prevention
- `AIResponseParser` strips markdown code fences, parses JSON with Jackson, validates enums (`Priority`, `TaskStatus`, `Complexity`), whitelists categories and `sortBy` fields, and truncates oversized text.
- **No SQL Generation**: Natural-language search never generates or executes SQL. Filters are mapped to `TaskSpecifications` and executed with user authorization.
- **No Auto-Save**: Suggestions are displayed for user review with **Accept** / **Reject** actions.

## Failure Handling
When Ollama is unreachable, times out, or returns invalid JSON/enums:
- `AIServiceImpl` catches `AIProviderException` and returns a structured fallback with `aiAvailable: false` and an explicit message stating AI is unavailable.
