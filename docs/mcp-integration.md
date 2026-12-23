# MCP Server Integration

## Overview
TeamHub exposes a real **Model Context Protocol (MCP)** server built with the official MCP Java SDK (`io.modelcontextprotocol.sdk:mcp-spring-webmvc`) using Spring WebMVC SSE transport.

- **SSE Endpoint**: `GET /sse`
- **Message Endpoint**: `POST /mcp/message`
- **Server Info**: `teamhub-mcp-server` (`1.0.0`)

## Exposed Tools

### 1. `searchTasks`
- **Inputs**:
  - `keyword` (optional string)
  - `status` (optional enum: `OPEN`, `IN_PROGRESS`, `COMPLETED`)
  - `priority` (optional enum: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
  - `assignedUser` (optional string)
- **Behavior**: Validates enums, resolves `assignedUser` via `UserRepository`, and delegates to `TaskService.searchTasks(...)` using the authenticated user's security context.

### 2. `getTaskDetails`
- **Inputs**:
  - `taskId` (required UUID string)
- **Behavior**: Validates UUID format and delegates to `TaskService.getTaskById(taskId, currentUser)` with ownership/role authorization.

## Security & Tool Discovery
1. An MCP client connects to `/sse` with `Authorization: Bearer <jwt>` and receives the session endpoint `/mcp/message`.
2. Client sends `tools/list` to discover `searchTasks` and `getTaskDetails` along with their JSON schemas.
3. Client sends `tools/call` when the AI decides a task lookup is needed.
4. `TeamHubMcpTools` verifies `SecurityContextHolder` authentication, enforces per-user task visibility, and returns `TaskDto` JSON without exposing `passwordHash` or tokens.
