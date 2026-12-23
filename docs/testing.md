# Testing Guide

## Backend Tests (JUnit 5, Mockito, Spring Boot Test, MockMvc)
Located in `backend/src/test/java/com/teamhub/`:
- `auth/AuthControllerIntegrationTest.java`: Registration, duplicate email (409), login, invalid credentials (401), `/api/auth/me`, unauthenticated access (401).
- `task/TaskControllerIntegrationTest.java`: Task CRUD, search, status/priority/assignee filtering, pagination, IDOR protection (403), invalid input/UUID/due date (400).
- `dashboard/DashboardControllerIntegrationTest.java`: DB-backed summary, priority distribution, status distribution.
- `ai/AIServiceAndParserTest.java`: AI provider success, provider failure fallback, invalid JSON/enum rejection, natural-language filter validation.
- `mcp/TeamHubMcpToolsTest.java`: `searchTasks`, `getTaskDetails`, UUID validation, unauthenticated rejection.

Run backend tests:
```bash
cd backend && mvn test
```

## Frontend Tests (Vitest + React Testing Library)
Located in `frontend/src/test/`:
- `LoginPage.test.tsx`: Login form validation.
- `TaskFormAndCreate.test.tsx`: Task validation, AI suggestion generation, Accept/Reject behavior.
- `TaskListPage.test.tsx`: Task listing, keyword filtering, pagination, error handling.
- `TaskDetailsPage.test.tsx`: AI summary generation and display.
- `AIAssistantPage.test.tsx`: Natural-language search results and error handling.

Run frontend tests:
```bash
cd frontend && npm test
```
