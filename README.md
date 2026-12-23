# TeamHub – AI-Powered Task Management System

TeamHub is a full-stack, production-oriented task management platform built with **Java 21 / Spring Boot 3.4**, **React / TypeScript / Material UI**, **PostgreSQL**, **Ollama** (local LLM), and an official **MCP (Model Context Protocol) Java SDK** server — all orchestrated with **Docker Compose**.

---

## Architecture

```mermaid
flowchart TD
    U[User] --> F[React TypeScript Frontend]
    F --> B[Spring Boot REST API]
    B --> D[(PostgreSQL)]
    B --> A[AI Service Interface]
    A --> O[Ollama LLM]
    B --> M[MCP Server]
    M --> T[Task Service]
    P[pgAdmin] --> D
```

---

## Key Features

- **Authentication & RBAC**: JWT authentication, BCrypt password hashing, `ADMIN` and `USER` roles, refresh token revocation on logout, admin user management.
- **Task Management**: Full CRUD, user assignment, priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), status (`OPEN`, `IN_PROGRESS`, `COMPLETED`), due dates, activity logs, backend search/filtering/sorting/pagination via JPA Specifications.
- **Real-Time Dashboard**: Database-backed summary cards, priority & status distribution charts (Recharts), recent tasks, and overdue tasks scoped to the user's authorization.
- **Local AI Assistant (Ollama)**:
  - **Task Classification & Priority Suggestions**: Suggests category, priority, complexity, effort, and due-date range with explicit **Accept / Reject** review (never auto-saves).
  - **AI Task Summary**: Structured breakdown of what needs to be done, why it is required, key activities, and expected outcome.
  - **Natural Language Task Search**: Translates natural-language questions into validated, whitelisted filter objects executed safely via JPA Specifications (never generates or executes SQL).
  - **Graceful Fallbacks**: Handles unavailable Ollama instances, timeouts, and invalid JSON without crashing or fabricating AI responses.
- **MCP Server**: Official MCP Java SDK (`mcp-spring-webmvc`) SSE server exposing `searchTasks` and `getTaskDetails` tools with argument validation and JWT-enforced access control.

---

## Prerequisites

- **Docker Desktop** and **Docker Compose** (no local Java, Node.js, PostgreSQL, pgAdmin, or Ollama installation required).

---

## Quick Start (Docker Compose)

1. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   *(Update secrets/passwords in `.env` as needed before starting.)*

2. **First-time startup (build and start all 5 services)**:
   ```bash
   docker compose up -d --build
   ```

3. **Pull the local Ollama LLM model**:
   ```bash
   docker compose exec ollama ollama pull qwen2.5:1.5b
   ```

4. **Check container health and status**:
   ```bash
   docker compose ps
   ```

5. **View logs**:
   ```bash
   docker compose logs -f backend
   docker compose logs -f frontend
   ```

6. **Stop services (preserving database and Ollama model volumes)**:
   ```bash
   docker compose down
   ```

7. **Full cleanup (removes persistent volumes)**:
   ```bash
   docker compose down -v
   ```

---

## Application URLs

| Service | URL |
| --- | --- |
| **Frontend (TeamHub UI)** | http://localhost:5173 |
| **Backend REST API** | http://localhost:8080 |
| **Swagger / OpenAPI UI** | http://localhost:8080/swagger-ui/index.html |
| **pgAdmin 4** | http://localhost:5050 |
| **PostgreSQL** | `localhost:5432` |
| **Ollama API** | http://localhost:11434 |
| **MCP SSE Endpoint** | http://localhost:8080/sse |

---

## Development Seed Accounts

When `APP_SEED_ENABLED=true` (configured in `.env` for development only; disable in production):
- **Admin**: configured via `APP_SEED_ADMIN_EMAIL` / `APP_SEED_ADMIN_PASSWORD` (default in `.env.example`: `admin@teamhub.local`)
- **Standard User**: configured via `APP_SEED_USER_EMAIL` / `APP_SEED_USER_PASSWORD` (default in `.env.example`: `alex@teamhub.local`)

---

## pgAdmin Connection Instructions

1. Open http://localhost:5050 and sign in with `PGADMIN_DEFAULT_EMAIL` and `PGADMIN_DEFAULT_PASSWORD` from `.env`.
2. **TeamHub PostgreSQL** is pre-configured via `docker/pgadmin/servers.json` using the internal Docker hostname `postgres` and port `5432`.
3. Enter `POSTGRES_PASSWORD` when prompted to connect.

---

## Database Migrations

Schema management is handled by **Flyway** (`backend/src/main/resources/db/migration/V1__init_schema.sql`), creating `users`, `tasks`, `task_comments`, `task_activity_logs`, and `refresh_tokens` with UUID primary keys, `CHECK` constraints, foreign keys, and search indexes. Hibernate runs with `ddl-auto: validate`.

---

## Documentation Index

- [Architecture Overview](docs/architecture.md)
- [AI Integration Guide](docs/ai-integration.md)
- [MCP Server Integration](docs/mcp-integration.md)
- [Security & Limitations](docs/security.md)
- [Testing Guide](docs/testing.md)
- [AI Development Log](docs/ai-development-log.md)
