# AI Development Log

This log documents key engineering decisions, code-review findings, and refinements made while building TeamHub.

1. **Docker & Service Initialization**:
   - Separated Ollama model pulling (`ollama pull qwen2.5:3b`) from backend startup so the backend remains healthy even if the local LLM is temporarily unavailable or still downloading.
   - Pre-configured pgAdmin (`docker/pgadmin/servers.json`) to connect to `postgres` over the internal `teamhub-network`.

2. **Security & IDOR Review**:
   - Added `TaskSpecifications.accessibleBy(currentUser)` across task listing, dashboard metrics, AI natural-language search, and MCP `searchTasks` so regular users can only view tasks they created or are assigned to.
   - Whitelisted `sortBy` fields in both `TaskService` and `AIResponseParser` to prevent `PropertyReferenceException` errors or unexpected sorting from untrusted/LLM inputs.

3. **AI Reliability & Prompt Injection Defense**:
   - Isolated Ollama HTTP calls behind `AIProvider` (`OllamaAIProvider`) and moved prompt templates to `resources/prompts/`.
   - Added `PromptTemplateService` sanitization to neutralize delimiter injection inside `<TASK_DATA>` and `<USER_QUERY>`.
   - Ensured `AIServiceImpl` returns explicit `aiAvailable: false` fallbacks rather than fabricating suggestions when Ollama is offline.

4. **MCP Server Integration**:
   - Used the official `io.modelcontextprotocol.sdk:mcp-spring-webmvc` SDK (`McpSyncServer` + `WebMvcSseServerTransportProvider`) rather than simulating MCP with REST endpoints, and enforced `SecurityContextHolder` authentication inside `TeamHubMcpTools`.
