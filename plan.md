# TeamHub – Master Implementation Plan

> **Reference Document**: This plan captures **100% of the requirements** from the Master Development Prompt for **TeamHub** (AI-Powered Task Management System with MCP Integration and Complete Docker Environment). Refer to this file before, during, and after every phase to ensure zero missed requirements.

---

## 1. Project Overview & Strict Development Rules

- **Project Name**: TeamHub
- **Project Type**: AI-Powered Task Management System
- **Core Objective**: Full-stack, production-oriented task management platform allowing users to create, assign, track, update, prioritize, search, and manage tasks, integrated with a real local AI assistant (Ollama) and a real MCP server.
- **AI Capabilities**:
  - Classify tasks
  - Recommend task priorities
  - Estimate task complexity
  - Suggest effort and due-date ranges
  - Summarize tasks
  - Search tasks using natural language
  - Identify tasks that should be addressed first
- **Strict Rules**:
  1. Do not skip any functional requirement.
  2. Do not create a static-only frontend or hardcoded dashboard statistics.
  3. Do not create fake AI responses or hardcoded suggestion objects.
  4. Do not allow LLM-generated SQL execution or concatenate AI strings into queries.
  5. Do not allow AI to save/modify tasks automatically without user confirmation.
  6. Do not expose JPA entities directly through APIs (always use DTOs).
  7. Do not put business logic inside controllers or prompt/HTTP calls inside task controllers.
  8. Do not place all frontend code in `App.tsx` or one component; keep TypeScript `strict` mode enabled and avoid `any`.
  9. Do not hardcode secrets, real passwords, or API keys in source code; never commit `.env`.
  10. Do not leave important functionality as `TODO` comments or use mock data in production workflows.
  11. Do not claim tests passed unless executed; do not claim Docker works unless containers were verified.
  12. Do not silently ignore errors; never expose stack traces or secrets in production error responses.
  13. Maintain documentation integrity and ensure every frontend feature connects to the actual backend.

---

## 2. Technology Stack

### Backend
- **Java 21**
- **Spring Boot 3.x** (Spring Web, Spring Data JPA, Hibernate, Spring Validation, Spring Security, Spring Boot Actuator)
- **Springdoc OpenAPI / Swagger** (`/swagger-ui/index.html`)
- **Flyway** for PostgreSQL database migrations
- **Maven**
- **MCP Java SDK** (official SDK compatible with Spring Boot 3.x / Java 21)
- **Testing**: JUnit 5, Mockito, Spring Boot Test, MockMvc, Testcontainers (where practical)

### Frontend
- **React** + **TypeScript** (strict mode) + **Vite**
- **React Router**
- **TanStack Query**
- **Axios** (centralized configuration + auth interceptors)
- **Material UI (MUI)**
- **React Hook Form** + **Zod** validation
- **Recharts** for dashboard visualizations
- **Testing**: Vitest + React Testing Library

### Database & Admin
- **PostgreSQL**
- **pgAdmin 4**

### AI Integration
- **Ollama** (local LLM container, no paid subscription required)
- **Model**: `qwen2.5:3b` (configurable via env var)
- **Integration**: Ollama HTTP API behind `AIProvider` interface (`OllamaAIProvider` implementation, extensible to `OpenAIProvider` etc.)

### DevOps
- **Docker** & **Docker Compose**
- Multi-stage `Dockerfile`s for frontend and backend
- Environment variables (`.env`, `.env.example`)
- Named persistent Docker volumes
- Container health checks, service dependencies, Docker networks, restart policies

---

## 3. Architecture & Directory Structure

### Layered Architecture
- **Backend**: `Controller Layer -> Service Layer -> Repository Layer -> PostgreSQL Database`
  - Supporting layers: DTO, Entity, Mapper, Validation, Exception Handling (`@RestControllerAdvice`), Security (JWT + BCrypt), AI Integration, MCP Integration, Configuration.
- **Frontend**: `React App -> Pages -> Reusable Components -> Hooks -> API Services -> Backend REST APIs`
- **AI**: `React AI Interface -> Spring Boot AI Controller -> AI Service Interface -> AI Provider Implementation -> Ollama HTTP API -> Locally Running LLM` (independent of task business logic)
- **MCP**: `MCP Client / Inspector -> MCP Server (SSE/HTTP or Stdio transport) -> Task Service (with auth & validation)`

### Planned Directory Structure
```text
teamhub/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/teamhub/
│   │   │   │   ├── config/
│   │   │   │   ├── security/
│   │   │   │   ├── auth/
│   │   │   │   ├── user/
│   │   │   │   ├── task/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── ai/
│   │   │   │   │   ├── provider/
│   │   │   │   │   ├── service/
│   │   │   │   │   ├── dto/
│   │   │   │   │   ├── prompt/
│   │   │   │   │   ├── parser/
│   │   │   │   │   └── exception/
│   │   │   │   ├── mcp/
│   │   │   │   ├── common/
│   │   │   │   └── TeamHubApplication.java
│   │   │   └── resources/
│   │   │       ├── db/migration/
│   │   │       ├── prompts/
│   │   │       │   ├── task-classification.prompt
│   │   │       │   ├── task-summary.prompt
│   │   │       │   └── natural-language-search.prompt
│   │   │       └── application.yml
│   │   └── test/
│   ├── Dockerfile
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── tasks/
│   │   │   ├── dashboard/
│   │   │   └── ai/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   │   └── api/
│   │   │       ├── auth/
│   │   │       ├── task/
│   │   │       └── ai/
│   │   ├── types/
│   │   ├── schemas/
│   │   ├── utils/
│   │   ├── theme/
│   │   └── routes/
│   ├── public/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/
│   ├── architecture.md
│   ├── ai-integration.md
│   ├── mcp-integration.md
│   ├── security.md
│   ├── testing.md
│   └── ai-development-log.md
├── docker/
│   └── pgadmin/
│       └── servers.json
├── docker-compose.yml
├── .env.example
├── .gitignore
├── plan.md
└── README.md
```

---

## 4. Docker Environment Requirements

- **Services**:
  1. `postgres` (`postgres:16-alpine`) — Port `5432`, persistent volume `postgres_data`, health check `pg_isready`.
  2. `pgadmin` (`dpage/pgadmin4`) — Port `5050:80`, persistent volume `pgadmin_data`, pre-configured `servers.json` connecting to `postgres` via internal Docker network, depends on `postgres`.
  3. `ollama` (`ollama/ollama`) — Port `11434`, persistent volume `ollama_data`, health check.
  4. `backend` (multi-stage Maven + Eclipse Temurin 21 JRE) — Port `8080`, depends on `postgres` (`service_healthy`), gracefully handles temporary `ollama` unavailability, health check via `/actuator/health`.
  5. `frontend` (multi-stage Node 20 build + Nginx) — Port `5173:80` (or `5173`), proxies `/api` to `backend:8080` or uses configured API URL, depends on `backend` (`service_healthy`).
- **Networking**: Dedicated bridge network `teamhub-network`.
- **Restart Policies**: `unless-stopped` on all services.
- **Ollama Model Initialization**: Document `docker compose exec ollama ollama pull qwen2.5:3b` (and/or optional init service/script that never blocks or fails app startup permanently if model pull is temporarily unavailable).
- **Files**: `.env.example`, `.gitignore` (excludes `.env`, secrets, `target/`, `dist/`, `node_modules/`, etc.), `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`.
- **Required Commands Documented**:
  - `docker compose up -d --build`
  - `docker compose exec ollama ollama pull qwen2.5:3b`
  - `docker compose ps`
  - `docker compose logs -f backend`
  - `docker compose logs -f frontend`
  - `docker compose down`
  - `docker compose down -v`

---

## 5. Database Design (PostgreSQL + Flyway)

- **Schema Management**: Flyway migrations in `backend/src/main/resources/db/migration/` (`V1__...`, `V2__...`, etc.). Hibernate `ddl-auto: validate`.
- **Tables**:
  - `users`: `id` (UUID PK), `full_name`, `email` (UNIQUE), `password_hash`, `role` (`ADMIN`, `USER`), `active` (boolean), `created_at`, `updated_at`.
  - `tasks`: `id` (UUID PK), `title`, `description`, `assigned_to` (FK -> `users.id`), `created_by` (FK -> `users.id`), `category`, `priority` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), `status` (`OPEN`, `IN_PROGRESS`, `COMPLETED`), `due_date`, `created_at`, `updated_at`.
  - `task_comments`: `id` (UUID PK), `task_id` (FK -> `tasks.id`), `author_id` (FK -> `users.id`), `content`, `created_at`, `updated_at`.
  - `task_activity_logs`: `id` (UUID PK), `task_id` (FK -> `tasks.id`), `actor_id` (FK -> `users.id`), `action`, `details`, `created_at`.
  - `refresh_tokens`: `id` (UUID PK), `user_id` (FK -> `users.id`), `token` (UNIQUE), `expires_at`, `revoked`, `created_at`.
- **Constraints & Indexes**:
  - CHECK constraints / PostgreSQL-safe enum validation preventing invalid `role`, `priority`, `status`.
  - Foreign key constraints with appropriate `ON DELETE` rules.
  - Indexes on `users(email)`, `tasks(status)`, `tasks(priority)`, `tasks(assigned_to)`, `tasks(created_by)`, `tasks(due_date)`, `tasks(created_at)`, `task_comments(task_id)`, `task_activity_logs(task_id)`.
  - Consistent UTC timestamps with automatic `created_at` and `updated_at` handling (JPA Auditing + DB triggers/defaults).

---

## 6. Authentication, Authorization & User Management

- **Endpoints**:
  - `POST /api/auth/register` (201 Created, handles duplicate email -> 409 Conflict)
  - `POST /api/auth/login` (200 OK, returns JWT + user info)
  - `POST /api/auth/logout` (200/204, invalidates refresh token / session)
  - `GET /api/auth/me` (200 OK, current authenticated user profile)
  - `GET /api/users` (Admin-only, list users)
  - `GET /api/users/{id}` (Admin or self)
  - `PUT /api/users/{id}` (Admin-only: activate/deactivate, update role)
  - `GET /api/users/assignable` (Authenticated users: active users for task assignment)
- **Security**:
  - BCrypt password hashing (`PasswordEncoder`).
  - Stateless JWT authentication filter (`Authorization: Bearer <token>`), expiration handling.
  - Role-based authorization (`@PreAuthorize`, `ADMIN` vs `USER`).
  - Ownership & permission checks on tasks (prevent IDOR: users can access/manage tasks they created or are assigned to, or admins can access all — document exact policy clearly).
  - Never expose `password_hash`, tokens, or secrets in DTOs or logs.
  - CORS configuration, security headers, request size limits.
  - Development-only seed data mechanism (e.g., `@Profile("dev")` or configurable `APP_SEED_ENABLED=true`) with documented dev accounts; never ship hardcoded production admin passwords.

---

## 7. Core Task Management, Search, Filtering & Pagination

- **Endpoints**:
  - `POST /api/tasks` (201 Created)
  - `GET /api/tasks` (200 OK, paginated)
  - `GET /api/tasks/{id}` (200 OK)
  - `PUT /api/tasks/{id}` (200 OK)
  - `DELETE /api/tasks/{id}` (204 No Content)
- **Validation & Business Rules**:
  - `title` mandatory (non-blank, max length e.g. 200).
  - `description` sensible max length (e.g. 5000).
  - `priority` valid enum (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `status` valid enum (`OPEN`, `IN_PROGRESS`, `COMPLETED`).
  - `assignedTo` must reference an existing & active user.
  - `dueDate` follows documented business rule (e.g., cannot be in the past on creation unless explicitly allowed, validated cleanly).
  - Invalid UUIDs return `400 Bad Request` with clear message.
  - Activity log entries recorded on create/update/status/priority/assignment changes.
- **Search, Filtering, Sorting & Pagination**:
  - Implemented on backend using **Spring Data JPA Specifications**.
  - Search by `title` and `description` (case-insensitive).
  - Filter by `status`, `priority`, `assignedTo` (user ID).
  - Sort by `createdAt`, `dueDate` (`ASC` / `DESC`).
  - Pagination (`page`, `size`, total elements, total pages).
  - Combined filtering + clear all filters synchronized with frontend URL/state.

---

## 8. Dashboard

- **Endpoints** (all DB-backed, respecting current user's authorization scope):
  - `GET /api/dashboard/summary` -> total, open, inProgress, completed, overdue counts
  - `GET /api/dashboard/priority-distribution` -> counts grouped by `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
  - `GET /api/dashboard/status-distribution` -> counts grouped by `OPEN`, `IN_PROGRESS`, `COMPLETED`
  - `GET /api/dashboard/recent-tasks` -> recent accessible tasks
  - `GET /api/dashboard/overdue-tasks` -> overdue accessible tasks (`dueDate < now` and `status != COMPLETED`)
- **Frontend**: Summary statistic cards, Priority distribution chart (Recharts), Task status distribution chart (Recharts), Recent tasks section, Overdue tasks section, quick navigation to task details, loading/empty/error states.

---

## 9. AI Integration (Ollama + Extensible `AIProvider`)

- **Architecture**:
  - `AIProvider` interface (`String generateResponse(String prompt);` + availability check).
  - `OllamaAIProvider` using configurable endpoint URL, model name (`qwen2.5:3b`), timeouts, temperature/tokens.
  - `AIService` separated from `TaskService` and task controllers.
  - Prompt templates stored in `backend/src/main/resources/prompts/`:
    - `task-classification.prompt`
    - `task-summary.prompt`
    - `natural-language-search.prompt`
  - Prompt injection resistance: treat user-provided title/description/query as untrusted data inside delimited blocks; instruct model not to invent data or reveal system prompts/secrets.
- **Failure Handling & Fallbacks**:
  - Handle provider unavailable, connection timeout, invalid JSON, malformed output, empty response, unexpected output, token/size limits.
  - Return structured fallback with `aiAvailable: false` / explicit notice that AI is unavailable (never pretend fallback data came from the LLM); return `503 Service Unavailable` or documented degraded response as appropriate.
- **Feature A – Task Classification & Priority Suggestion** (`POST /api/ai/task-suggestions`):
  - Input: `title`, `description`.
  - Output JSON: `category` (from documented allowed list), `priority` (`LOW|MEDIUM|HIGH|CRITICAL`), `complexity` (`LOW|MEDIUM|HIGH`), `estimatedEffort`, `suggestedDueDateRange`, `reasoning`.
  - Validated with Java DTO validation & safe JSON parser; sanitized & length-limited; rejects invalid enums.
  - UI: "Generate AI Suggestions" button, review panel with **Accept** (populates editable form fields without saving) and **Reject** (leaves form unchanged).
- **Feature B – Task Summary** (`POST /api/ai/task-summary`):
  - Input: `taskId` (fetches actual task from PostgreSQL with authorization check).
  - Output: structured summary explaining what needs to be done, why it is required, important activities, expected outcome. Does not modify task data.
- **Feature C – Natural Language Task Search** (`POST /api/ai/task-search`):
  - Input: natural language `query`.
  - Workflow: `User query -> AI generates structured filter JSON (keyword, status, priority, assignedUser, overdueOnly, sortBy, sortDirection) -> Backend validates & whitelists all fields/enums -> Resolves assignedUser against actual DB users -> Executes safe JPA Specification with user authorization -> Returns actual DB tasks + AI explanation (prioritization strategy for "which tasks should be addressed first?")`.
  - **Never** generate or execute SQL from LLM output.

---

## 10. MCP Server Integration

- **Implementation**: Real MCP server using the **official MCP Java SDK** (`io.modelcontextprotocol.sdk:mcp` / Spring AI or official Java MCP SDK HTTP/SSE transport) integrated cleanly in `com.teamhub.mcp`.
- **Tools Exposed**:
  1. `searchTasks`: Inputs `keyword` (optional), `status` (optional), `priority` (optional), `assignedUser` (optional). Validates inputs, enforces user authorization, delegates to `TaskService`, returns actual task DTOs (no password hashes/secrets).
  2. `getTaskDetails`: Input `taskId` (UUID). Validates UUID, enforces user authorization, handles invalid ID / not found, returns complete accessible task details.
- **Client Integration & Documentation**: Connect/demonstrate MCP tool discovery & invocation (e.g., via MCP endpoint / client test or assistant integration) and document in `docs/mcp-integration.md`.

---

## 11. Frontend UI/UX & Code Architecture

- **Theme**: MUI SaaS design (Indigo/Blue primary, light neutral gray background, white cards, dark slate text, Green/Amber/Red semantic colors), responsive layout.
- **Pages (9)**:
  1. Login (`/login`)
  2. Registration (`/register`)
  3. Dashboard (`/`)
  4. Task List (`/tasks`)
  5. Create Task (`/tasks/new`)
  6. Task Details (`/tasks/:id`)
  7. Edit Task (`/tasks/:id/edit`)
  8. AI Assistant (`/ai-assistant`)
  9. User Management (`/admin/users` — Admin-only)
- **Quality**: Protected routes, Error boundaries, Toast notifications, Confirmation dialogs (e.g., delete task), Loading indicators, Empty states, Central Axios instance with JWT interceptor, React Hook Form + Zod schemas, TypeScript `strict: true`.

---

## 12. Global Error Handling & REST Conventions

- `@RestControllerAdvice` returning:
  ```json
  {
    "timestamp": "2026-12-11T10:00:00Z",
    "status": 400,
    "error": "Bad Request",
    "message": "Task title is required",
    "path": "/api/tasks",
    "validationErrors": { "title": "Title must not be blank" }
  }
  ```
- Handles validation errors (400/422), entity not found (404), duplicate records (409), invalid UUID (400), DB errors, auth errors (401), access denied (403), AI provider failures (503), unexpected exceptions (500).

---

## 13. Testing Requirements

### Backend Tests (JUnit 5, Mockito, Spring Boot Test, MockMvc, Testcontainers)
- User registration & login
- Create, update, delete, retrieve task
- Search tasks, filter by status, filter by priority, filter by assigned user, pagination
- Dashboard statistics
- Invalid task input & invalid due date
- Unauthorized access (401/403 & IDOR protection)
- AI provider success, AI provider failure, invalid AI JSON, AI suggestion validation, natural-language filter validation
- MCP `searchTasks` & `getTaskDetails`

### Frontend Tests (Vitest, React Testing Library)
- Login validation
- Task creation & task form validation
- Task listing, filtering, pagination
- AI suggestion generation, acceptance, rejection
- AI summary display
- Natural-language search
- Error handling

---

## 14. Documentation & Deliverables

- `README.md` (complete setup, Mermaid architecture diagram, Docker/Ollama/pgAdmin instructions, env vars, API/AI/MCP/testing/troubleshooting/security limitations/future improvements)
- `docs/architecture.md`
- `docs/ai-integration.md`
- `docs/mcp-integration.md`
- `docs/security.md`
- `docs/testing.md`
- `docs/ai-development-log.md`
- `.env.example`, `.gitignore`

---

## 15. Execution Plan (11 Phases)

1. **Phase 1 – Project Foundation and Docker**: Directory structure, `docker-compose.yml`, `.env.example`, `.gitignore`, Dockerfiles, PostgreSQL, pgAdmin, Ollama, verify containers & connectivity.
2. **Phase 2 – Backend Foundation**: Spring Boot 3.x, PostgreSQL + Flyway migrations, entities, repositories, DTOs, services, controllers, validation, `@RestControllerAdvice`, Swagger, initial backend tests.
3. **Phase 3 – Authentication and Authorization**: Registration, login, logout, `/api/auth/me`, JWT, BCrypt, `ADMIN`/`USER` roles, user management, dev seed data, auth tests.
4. **Phase 4 – Core Task Management**: Full CRUD, assignment, status, priority, due date, JPA Specifications search/filter/sort/pagination, activity logs, task tests.
5. **Phase 5 – Dashboard**: DB-backed summary, priority/status distribution, recent & overdue tasks, authorization scoping, dashboard tests.
6. **Phase 6 – Frontend Foundation**: Vite + React + TS strict, MUI theme, router, Axios, auth context/store, protected routes, responsive layout/sidebar/header, login & register pages.
7. **Phase 7 – Frontend Task Management**: Dashboard page, Task List (search/filter/sort/pagination), Create/Edit/Details/Delete Task, User Management (Admin).
8. **Phase 8 – AI Integration**: `AIProvider` + `OllamaAIProvider`, prompt templates, Feature A (suggestions + accept/reject), Feature B (summary), Feature C (NL search + safe filter validation + prioritization), failure handling.
9. **Phase 9 – MCP Integration**: Official MCP Java SDK server, `searchTasks` & `getTaskDetails` tools, validation, access control, client/documentation.
10. **Phase 10 – Testing and Security**: Complete backend & frontend test suites, integration tests, security review & fixes.
11. **Phase 11 – Final Docker Verification**: Clean `docker compose up -d --build`, verify Postgres migrations, backend health, frontend UI, pgAdmin, Ollama model, all features end-to-end, restart persistence, finalize all docs.

---

## 16. Final Acceptance Checklist

- [ ] **Infrastructure**: Frontend, Backend, PostgreSQL, pgAdmin, Ollama all in Docker; persistent volumes; health checks; env vars; clean startup.
- [ ] **Backend**: Java 21, Spring Boot, JPA, PostgreSQL, Flyway, REST APIs, validation, global exception handling, Swagger, auth, authorization.
- [ ] **Task Management**: Create, view list, view details, update, delete, assign, status, priority, due date, search, filter, sort, pagination.
- [ ] **Dashboard**: Total, open, in-progress, completed, overdue, priority distribution, status distribution — all real backend values.
- [ ] **AI**: Real Ollama integration, `AIProvider` interface, classification, priority, complexity, effort, due-date range, reasoning, accept/reject, summary, NL search, safe filter validation, no SQL generation, failure handling, prompt templates, structured JSON.
- [ ] **MCP**: Real MCP server, `searchTasks`, `getTaskDetails`, input validation, access control, documentation (+ client integration if practical).
- [ ] **Frontend**: Login, Registration, Dashboard, Task List, Create Task, Task Details, Edit Task, AI Assistant, User Management, responsive design, validation, loading/error states.
- [ ] **Quality & Deliverables**: Backend tests, Frontend tests, Integration tests, `README.md`, Mermaid diagram, API docs, Flyway migrations, `.env.example`, AI docs, MCP docs, Security docs, AI dev log.
