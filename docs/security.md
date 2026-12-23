# Security Architecture & Limitations

## Implemented Controls
- **Password Security**: BCrypt hashing via `BCryptPasswordEncoder`. Password hashes are excluded from all DTOs and logs.
- **Authentication**: Stateless JWT (`HMAC-SHA256`) with configurable expiration and refresh token revocation on logout.
- **Authorization & IDOR Prevention**:
  - Role-based access (`ADMIN` vs `USER`) enforced via `@PreAuthorize` and `SecurityConfig`.
  - Task access, updates, and deletions verify that the user is either an `ADMIN`, the task creator, or the task assignee.
  - Dashboard and AI natural-language search queries apply `TaskSpecifications.accessibleBy(currentUser)`.
- **AI Security**:
  - Strict JSON schema parsing and enum/sort-field whitelisting.
  - Zero LLM-generated SQL execution.
  - Prompt delimiter sanitization against prompt injection.
- **HTTP & Input Security**:
  - Bean Validation on all request DTOs.
  - CORS restricted to `CORS_ALLOWED_ORIGINS`.
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).
  - Stack traces disabled in production responses (`server.error.include-stacktrace: never`).

## Known Limitations (Future Hardening)
- JWT access tokens are stateless until expiration; adding a short-lived access token + refresh rotation endpoint or Redis blocklist would allow immediate access-token revocation.
- Rate limiting on `/api/auth/login` and `/api/ai/*` is not yet configured at the application gateway level.
- TLS termination should be configured via a reverse proxy (e.g., Nginx/Traefik with HTTPS) in production deployments.
