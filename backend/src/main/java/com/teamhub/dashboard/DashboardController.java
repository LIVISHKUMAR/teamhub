package com.teamhub.dashboard;

import com.teamhub.security.CurrentUser;
import com.teamhub.task.TaskDto;
import com.teamhub.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Database-backed dashboard analytics and task metrics")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    @Operation(summary = "Get task summary counts")
    public ResponseEntity<DashboardSummaryDto> getSummary(@CurrentUser User currentUser) {
        return ResponseEntity.ok(dashboardService.getSummary(currentUser));
    }

    @GetMapping("/priority-distribution")
    @Operation(summary = "Get task counts grouped by priority")
    public ResponseEntity<List<DistributionItemDto>> getPriorityDistribution(@CurrentUser User currentUser) {
        return ResponseEntity.ok(dashboardService.getPriorityDistribution(currentUser));
    }

    @GetMapping("/status-distribution")
    @Operation(summary = "Get task counts grouped by status")
    public ResponseEntity<List<DistributionItemDto>> getStatusDistribution(@CurrentUser User currentUser) {
        return ResponseEntity.ok(dashboardService.getStatusDistribution(currentUser));
    }

    @GetMapping("/recent-tasks")
    @Operation(summary = "Get most recently created accessible tasks")
    public ResponseEntity<List<TaskDto>> getRecentTasks(@CurrentUser User currentUser) {
        return ResponseEntity.ok(dashboardService.getRecentTasks(currentUser));
    }

    @GetMapping("/overdue-tasks")
    @Operation(summary = "Get overdue accessible tasks")
    public ResponseEntity<List<TaskDto>> getOverdueTasks(@CurrentUser User currentUser) {
        return ResponseEntity.ok(dashboardService.getOverdueTasks(currentUser));
    }

    @GetMapping("/completion-overview")
    @Operation(summary = "Get daily created vs completed task counts")
    public ResponseEntity<List<CompletionOverviewPointDto>> getCompletionOverview(
            @CurrentUser User currentUser,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(dashboardService.getCompletionOverview(currentUser, days));
    }
}
