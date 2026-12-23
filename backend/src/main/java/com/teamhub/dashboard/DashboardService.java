package com.teamhub.dashboard;

import com.teamhub.task.*;
import com.teamhub.user.User;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Service
public class DashboardService {

    private final TaskRepository taskRepository;
    private final TaskMapper taskMapper;

    public DashboardService(TaskRepository taskRepository, TaskMapper taskMapper) {
        this.taskRepository = taskRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary(User currentUser) {
        Specification<Task> scope = TaskSpecifications.accessibleBy(currentUser);
        Instant now = Instant.now();

        long total = taskRepository.count(scope);
        long open = taskRepository.count(scope.and(TaskSpecifications.hasStatus(TaskStatus.OPEN)));
        long inProgress = taskRepository.count(scope.and(TaskSpecifications.hasStatus(TaskStatus.IN_PROGRESS)));
        long completed = taskRepository.count(scope.and(TaskSpecifications.hasStatus(TaskStatus.COMPLETED)));
        long overdue = taskRepository.count(scope.and(TaskSpecifications.isOverdue(true, now)));

        return new DashboardSummaryDto(total, open, inProgress, completed, overdue);
    }

    @Transactional(readOnly = true)
    public List<DistributionItemDto> getPriorityDistribution(User currentUser) {
        Specification<Task> scope = TaskSpecifications.accessibleBy(currentUser);
        return Arrays.stream(Priority.values())
            .map(p -> new DistributionItemDto(
                p.name(),
                taskRepository.count(scope.and(TaskSpecifications.hasPriority(p)))
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<DistributionItemDto> getStatusDistribution(User currentUser) {
        Specification<Task> scope = TaskSpecifications.accessibleBy(currentUser);
        return Arrays.stream(TaskStatus.values())
            .map(s -> new DistributionItemDto(
                s.name(),
                taskRepository.count(scope.and(TaskSpecifications.hasStatus(s)))
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskDto> getRecentTasks(User currentUser) {
        Specification<Task> scope = TaskSpecifications.accessibleBy(currentUser);
        return taskRepository.findAll(
            scope,
            PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).getContent().stream().map(taskMapper::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskDto> getOverdueTasks(User currentUser) {
        Specification<Task> spec = TaskSpecifications.accessibleBy(currentUser)
            .and(TaskSpecifications.isOverdue(true, Instant.now()));
        return taskRepository.findAll(
            spec,
            PageRequest.of(0, 5, Sort.by(Sort.Direction.ASC, "dueDate"))
        ).getContent().stream().map(taskMapper::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<CompletionOverviewPointDto> getCompletionOverview(User currentUser, int days) {
        int safeDays = Math.min(Math.max(days, 1), 30);
        Specification<Task> scope = TaskSpecifications.accessibleBy(currentUser);
        List<Task> tasks = taskRepository.findAll(scope);

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM d");
        List<CompletionOverviewPointDto> points = new ArrayList<>();

        for (int i = safeDays - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            Instant start = day.atStartOfDay(ZoneOffset.UTC).toInstant();
            Instant end = day.plus(1, ChronoUnit.DAYS).atStartOfDay(ZoneOffset.UTC).toInstant();

            long createdCount = tasks.stream()
                .filter(t -> t.getCreatedAt() != null && !t.getCreatedAt().isBefore(start) && t.getCreatedAt().isBefore(end))
                .count();
            long completedCount = tasks.stream()
                .filter(t -> t.getStatus() == TaskStatus.COMPLETED && t.getUpdatedAt() != null
                    && !t.getUpdatedAt().isBefore(start) && t.getUpdatedAt().isBefore(end))
                .count();

            points.add(new CompletionOverviewPointDto(day.format(fmt), completedCount, createdCount));
        }
        return points;
    }
}
