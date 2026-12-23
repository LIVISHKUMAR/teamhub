# TeamHub Architecture

## Backend Layered Architecture
```text
Controller Layer (REST + OpenAPI)
        ↓
Service Layer (Business Logic, Authorization, Activity Logging)
        ↓
Repository Layer (Spring Data JPA + JPA Specifications)
        ↓
PostgreSQL Database (Managed by Flyway)
```

Supporting layers:
- **DTO & Mapper**: `UserDto`, `TaskDto`, `DashboardSummaryDto` — JPA entities are never exposed directly in API responses.
- **Validation & Exception Handling**: Jakarta Bean Validation + `@RestControllerAdvice` (`GlobalExceptionHandler`) returning consistent `ApiErrorResponse` payloads.
- **Security**: Stateless JWT (`JwtAuthenticationFilter`), BCrypt password encoding, method-level `@PreAuthorize`, and per-task ownership checks.
- **AI Integration**: Decoupled via `AIProvider` (`OllamaAIProvider`) and `AIService`, with prompt templates in `resources/prompts/`.
- **MCP Integration**: Official MCP Java SDK (`McpSyncServer` + `WebMvcSseServerTransportProvider`) delegating to `TaskService`.

## Frontend Layered Architecture
```text
React App (ThemeProvider, ErrorBoundary, QueryClientProvider, AuthProvider)
        ↓
Routes & Pages (Login, Register, Dashboard, Tasks, Create/Edit/Details, AI Assistant, User Management)
        ↓
Reusable Components (AppLayout, TaskForm, TaskBadges, ConfirmDialog)
        ↓
API Services & Schemas (Central Axios client + Zod validation)
        ↓
Backend REST APIs (proxied via Nginx /api -> http://backend:8080/api)
```
