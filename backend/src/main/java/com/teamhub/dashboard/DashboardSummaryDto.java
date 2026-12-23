package com.teamhub.dashboard;

public record DashboardSummaryDto(
    long totalTasks,
    long openTasks,
    long inProgressTasks,
    long completedTasks,
    long overdueTasks
) {
}
