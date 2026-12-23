package com.teamhub.config;

import com.teamhub.role.RoleEntity;
import com.teamhub.role.RoleRepository;
import com.teamhub.task.*;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Component
@Profile({"dev", "default"})
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final TaskRepository taskRepository;
    private final TaskActivityLogRepository activityLogRepository;
    private final PasswordEncoder passwordEncoder;

    private final String adminEmail;
    private final String adminPassword;
    private final String userEmail;
    private final String userPassword;

    public DevDataSeeder(
            UserRepository userRepository,
            RoleRepository roleRepository,
            TaskRepository taskRepository,
            TaskActivityLogRepository activityLogRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.admin-email:admin@teamhub.local}") String adminEmail,
            @Value("${app.seed.admin-password:}") String adminPassword,
            @Value("${app.seed.user-email:alex@teamhub.local}") String userEmail,
            @Value("${app.seed.user-password:}") String userPassword) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.taskRepository = taskRepository;
        this.activityLogRepository = activityLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.userEmail = userEmail;
        this.userPassword = userPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (adminPassword == null || adminPassword.isBlank() || userPassword == null || userPassword.isBlank()) {
            log.warn("Dev seed skipped: APP_SEED_ADMIN_PASSWORD or APP_SEED_USER_PASSWORD is not configured.");
            return;
        }

        RoleEntity adminRole = roleRepository.findByNameIgnoreCase("ADMIN").orElseThrow();
        RoleEntity userRole = roleRepository.findByNameIgnoreCase("USER").orElseThrow();
        RoleEntity leadRole = roleRepository.findByNameIgnoreCase("PRODUCT_LEAD").orElse(userRole);
        RoleEntity engRole = roleRepository.findByNameIgnoreCase("ENGINEER").orElse(userRole);
        RoleEntity designRole = roleRepository.findByNameIgnoreCase("DESIGNER").orElse(userRole);

        List<User> team = new ArrayList<>();
        team.add(ensureUser("TeamHub Admin", adminEmail, adminPassword, adminRole));
        team.add(ensureUser("Alex Rivera", userEmail, userPassword, userRole));
        team.add(ensureUser("Alex Morgan", "alex.morgan@acmeproduct.io", userPassword, leadRole));
        team.add(ensureUser("Sarah Wilson", "sarah.wilson@acmeproduct.io", userPassword, designRole));
        team.add(ensureUser("John Smith", "john.smith@acmeproduct.io", userPassword, engRole));
        team.add(ensureUser("David Miller", "david.miller@acmeproduct.io", userPassword, engRole));
        team.add(ensureUser("Emily Johnson", "emily.johnson@acmeproduct.io", userPassword, engRole));
        team.add(ensureUser("Priya Patel", "priya.patel@acmeproduct.io", userPassword, designRole));
        team.add(ensureUser("Marcus Chen", "marcus.chen@acmeproduct.io", userPassword, engRole));
        team.add(ensureUser("Elena Rostova", "elena.rostova@acmeproduct.io", userPassword, leadRole));

        long existingCount = taskRepository.count();
        if (existingCount >= 50) {
            return;
        }

        List<TaskTemplate> templates = buildRealisticTemplates();
        Instant now = Instant.now();
        int needed = (int) Math.max(0, 50 - existingCount);
        User creator = team.get(0);

        for (int i = 0; i < needed && i < templates.size(); i++) {
            TaskTemplate tpl = templates.get(i);
            User assignee = team.get((i + 1) % team.size());

            Task task = new Task();
            task.setTitle(tpl.title());
            task.setDescription(tpl.description());
            task.setAssignedTo(assignee);
            task.setCreatedBy(creator);
            task.setCategory(tpl.category());
            task.setPriority(tpl.priority());
            task.setStatus(tpl.status());
            task.setDueDate(now.plus(tpl.dueOffsetDays(), ChronoUnit.DAYS));

            Task saved = taskRepository.save(task);

            TaskActivityLog createdLog = new TaskActivityLog();
            createdLog.setTask(saved);
            createdLog.setActor(creator);
            createdLog.setAction("TASK_CREATED");
            createdLog.setDetails("created task with priority " + saved.getPriority());
            activityLogRepository.save(createdLog);

            if (saved.getStatus() != TaskStatus.OPEN) {
                TaskActivityLog statusLog = new TaskActivityLog();
                statusLog.setTask(saved);
                statusLog.setActor(assignee);
                statusLog.setAction("TASK_UPDATED");
                statusLog.setDetails("updated status to " + saved.getStatus());
                activityLogRepository.save(statusLog);
            }
        }

        log.info("Development seed data initialized: {} users and {} total tasks.", team.size(), taskRepository.count());
    }

    private User ensureUser(String fullName, String email, String rawPassword, RoleEntity role) {
        String normalized = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalized).orElseGet(() -> {
            User u = new User();
            u.setFullName(fullName);
            u.setEmail(normalized);
            u.setPasswordHash(passwordEncoder.encode(rawPassword));
            u.setRole(role);
            u.setActive(true);
            return userRepository.save(u);
        });
    }

    private record TaskTemplate(
        String title,
        String description,
        String category,
        Priority priority,
        TaskStatus status,
        int dueOffsetDays
    ) {}

    private List<TaskTemplate> buildRealisticTemplates() {
        return List.of(
            new TaskTemplate("Improve API response time", "Dashboard takes >10s on large datasets. Add composite indexes and optimize JPA projections.", "Performance", Priority.HIGH, TaskStatus.IN_PROGRESS, 2),
            new TaskTemplate("Fix payment gateway issue", "Stripe webhook timeout on EU checkout causing intermittent 504 errors.", "Bug", Priority.CRITICAL, TaskStatus.IN_PROGRESS, -1),
            new TaskTemplate("Design onboarding screens", "Create 3-step workspace setup flow with role assignment and quick tour.", "Design", Priority.MEDIUM, TaskStatus.OPEN, 4),
            new TaskTemplate("Update authentication flow", "Migrate SSO tokens to PKCE OAuth 2.1 with rotating refresh tokens.", "Security", Priority.HIGH, TaskStatus.COMPLETED, -2),
            new TaskTemplate("Prepare deployment documentation", "Document Spring Boot, Flyway, and Docker Compose production runbook.", "Documentation", Priority.LOW, TaskStatus.OPEN, 7),
            new TaskTemplate("Audit mobile navigation contrast", "Ensure WCAG AA 4.5:1 contrast ratio on responsive drawer and badges.", "Accessibility", Priority.HIGH, TaskStatus.OPEN, -3),
            new TaskTemplate("Implement dynamic RBAC permissions", "Allow workspace admins to define custom roles and toggle granular permissions.", "Security", Priority.CRITICAL, TaskStatus.COMPLETED, 0),
            new TaskTemplate("Add CSV export for filtered tasks", "Export currently filtered task table rows with formatted dates and assignees.", "Feature", Priority.LOW, TaskStatus.OPEN, 10),
            new TaskTemplate("Optimize PostgreSQL connection pool", "Tune HikariCP max-pool-size and idle timeout for containerized workloads.", "Infrastructure", Priority.MEDIUM, TaskStatus.IN_PROGRESS, 3),
            new TaskTemplate("Review billing webhook retries", "Add exponential backoff and dead-letter logging for failed webhook deliveries.", "Performance", Priority.HIGH, TaskStatus.OPEN, 5),
            new TaskTemplate("Build Kanban drag-and-drop persistence", "Persist status transitions to PostgreSQL when dragging cards across columns.", "Feature", Priority.MEDIUM, TaskStatus.COMPLETED, -1),
            new TaskTemplate("Configure Ollama model health probe", "Verify /api/tags health endpoint and return graceful fallback when model is warming up.", "Infrastructure", Priority.HIGH, TaskStatus.COMPLETED, -4),
            new TaskTemplate("Add rate limiting to login endpoint", "Protect /api/auth/login against brute-force attempts using token bucket limits.", "Security", Priority.CRITICAL, TaskStatus.OPEN, 1),
            new TaskTemplate("Refactor TaskSpecifications predicates", "Consolidate overdue and keyword predicates for cleaner maintainability.", "Refactoring", Priority.LOW, TaskStatus.COMPLETED, -5),
            new TaskTemplate("Write integration tests for MCP tools", "Verify searchTasks and getTaskDetails enforce JWT authorization and UUID validation.", "Testing", Priority.HIGH, TaskStatus.IN_PROGRESS, 2),
            new TaskTemplate("Create dark mode color tokens", "Ensure Recharts tooltips, tables, and lavender AI cards adapt cleanly in dark mode.", "Design", Priority.MEDIUM, TaskStatus.COMPLETED, 0),
            new TaskTemplate("Fix calendar week-view date alignment", "Ensure Monday-first week view renders tasks on exact UTC local boundaries.", "Bug", Priority.MEDIUM, TaskStatus.OPEN, 6),
            new TaskTemplate("Add Flyway baseline verification", "Validate schema checksums on CI startup before running integration tests.", "Infrastructure", Priority.HIGH, TaskStatus.COMPLETED, -3),
            new TaskTemplate("Benchmark natural-language search latency", "Measure end-to-end qwen2.5:3b JSON filter generation time under 4 concurrent users.", "Performance", Priority.MEDIUM, TaskStatus.OPEN, 8),
            new TaskTemplate("Design empty state illustrations", "Add helpful empty state guidance for filtered task lists and search results.", "Design", Priority.LOW, TaskStatus.OPEN, 12),
            new TaskTemplate("Patch CORS preflight header handling", "Ensure Authorization and Content-Type headers are allowed on all API origins.", "Security", Priority.HIGH, TaskStatus.COMPLETED, -6),
            new TaskTemplate("Implement task activity audit trail", "Record actor, timestamp, and status diff on every task update.", "Feature", Priority.MEDIUM, TaskStatus.COMPLETED, -2),
            new TaskTemplate("Add Playwright E2E regression suite", "Automate login, dashboard, task CRUD, AI features, and logout checks.", "Testing", Priority.HIGH, TaskStatus.IN_PROGRESS, 1),
            new TaskTemplate("Resolve pgAdmin default email validation", "Use valid TLD in PGADMIN_DEFAULT_EMAIL so container passes startup check.", "Bug", Priority.HIGH, TaskStatus.COMPLETED, -1),
            new TaskTemplate("Document AI prompt injection defenses", "Explain untrusted input delimiters and enum whitelisting in docs/ai-integration.md.", "Documentation", Priority.MEDIUM, TaskStatus.COMPLETED, 0),
            new TaskTemplate("Optimize React Query cache invalidation", "Invalidate sidebar counts and dashboard metrics immediately after task mutations.", "Performance", Priority.MEDIUM, TaskStatus.IN_PROGRESS, 4),
            new TaskTemplate("Add user deactivation safeguard", "Prevent deactivated accounts from authenticating or receiving new task assignments.", "Security", Priority.CRITICAL, TaskStatus.OPEN, 2),
            new TaskTemplate("Support keyboard shortcuts in Task List", "Allow pressing '/' to focus search input and 'c' to open Create Task modal.", "Feature", Priority.LOW, TaskStatus.OPEN, 14),
            new TaskTemplate("Fix Recharts responsive container resize", "Prevent chart width flicker when toggling the navigation drawer.", "Bug", Priority.LOW, TaskStatus.IN_PROGRESS, 6),
            new TaskTemplate("Set up automated database backups", "Schedule nightly pg_dump snapshots to persistent backup volume.", "Infrastructure", Priority.HIGH, TaskStatus.OPEN, 9),
            new TaskTemplate("Validate AI suggestion reasoning length", "Truncate oversized LLM reasoning strings cleanly before rendering in modal.", "Security", Priority.MEDIUM, TaskStatus.COMPLETED, -3),
            new TaskTemplate("Add overdue badge indicator on Calendar", "Highlight overdue task pills in red on both Month and Week calendar views.", "Design", Priority.MEDIUM, TaskStatus.OPEN, 3),
            new TaskTemplate("Improve error toast readability", "Display backend validationErrors field-level messages cleanly in alerts.", "Feature", Priority.MEDIUM, TaskStatus.COMPLETED, -2),
            new TaskTemplate("Test concurrent task updates", "Verify optimistic behavior and activity log ordering under parallel PUT requests.", "Testing", Priority.MEDIUM, TaskStatus.OPEN, 11),
            new TaskTemplate("Upgrade Springdoc OpenAPI UI", "Verify Swagger UI /v3/api-docs renders Bearer JWT authorize button.", "Documentation", Priority.LOW, TaskStatus.COMPLETED, -4),
            new TaskTemplate("Add assignee workload calculation", "Compute real open vs completed task ratios per team member on /api/users/team.", "Feature", Priority.HIGH, TaskStatus.COMPLETED, 0),
            new TaskTemplate("Investigate Ollama octet-stream header", "Parse /api/generate raw string body with Jackson to avoid RestClient content-type errors.", "Bug", Priority.CRITICAL, TaskStatus.COMPLETED, -1),
            new TaskTemplate("Create notification popover for overdue tasks", "Show overdue task count badge on header bell icon with quick navigation.", "Feature", Priority.MEDIUM, TaskStatus.IN_PROGRESS, 3),
            new TaskTemplate("Audit JWT secret entropy requirements", "Ensure HS256 signing key enforces >= 256-bit length in production profile.", "Security", Priority.HIGH, TaskStatus.OPEN, 5),
            new TaskTemplate("Add multi-stage Docker build caching", "Cache Maven dependencies and npm modules in separate Dockerfile layers.", "Infrastructure", Priority.MEDIUM, TaskStatus.COMPLETED, -5),
            new TaskTemplate("Review Q4 sprint retrospective notes", "Summarize completed deliverables and carry-over priorities for next sprint.", "Support", Priority.LOW, TaskStatus.OPEN, 7),
            new TaskTemplate("Test invalid UUID error responses", "Ensure malformed UUID path variables return 400 Bad Request with ApiErrorResponse.", "Testing", Priority.MEDIUM, TaskStatus.COMPLETED, -2),
            new TaskTemplate("Add due-date validation on task creation", "Reject past due dates on creation while permitting updates to existing tasks.", "Feature", Priority.HIGH, TaskStatus.COMPLETED, -3),
            new TaskTemplate("Refine AI Assistant recent query history", "Allow clicking past queries in left sidebar without re-triggering duplicate requests.", "Feature", Priority.LOW, TaskStatus.IN_PROGRESS, 4),
            new TaskTemplate("Configure Nginx proxy timeouts for AI", "Set proxy_read_timeout 120s so local CPU LLM inference never times out at gateway.", "Infrastructure", Priority.HIGH, TaskStatus.COMPLETED, -1),
            new TaskTemplate("Support custom workspace role creation", "Allow admins to create new roles and configure default registration role.", "Security", Priority.HIGH, TaskStatus.IN_PROGRESS, 2),
            new TaskTemplate("Verify Flyway migration idempotency", "Test clean startup from empty volume and restart persistence with data intact.", "Testing", Priority.CRITICAL, TaskStatus.OPEN, 1),
            new TaskTemplate("Polish Settings AI Configuration tab", "Display real-time Ollama provider name, model, and connection status badge.", "Design", Priority.MEDIUM, TaskStatus.COMPLETED, 0),
            new TaskTemplate("Add support contact info in Help Center", "Provide quick links to Swagger API docs and security guidelines.", "Support", Priority.LOW, TaskStatus.OPEN, 15),
            new TaskTemplate("Finalize TeamHub v1.0 release checklist", "Confirm all unit, integration, and Playwright E2E tests pass before release.", "Documentation", Priority.HIGH, TaskStatus.OPEN, 3)
        );
    }
}
