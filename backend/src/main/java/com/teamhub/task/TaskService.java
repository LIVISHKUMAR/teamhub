package com.teamhub.task;

import com.teamhub.common.BadRequestException;
import com.teamhub.common.ForbiddenException;
import com.teamhub.common.PagedResponse;
import com.teamhub.common.ResourceNotFoundException;
import com.teamhub.user.User;
import com.teamhub.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Service
public class TaskService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
        "createdAt", "updatedAt", "dueDate", "priority", "status", "title"
    );

    private final TaskRepository taskRepository;
    private final TaskActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;
    private final TaskMapper taskMapper;

    public TaskService(
            TaskRepository taskRepository,
            TaskActivityLogRepository activityLogRepository,
            UserRepository userRepository,
            TaskMapper taskMapper) {
        this.taskRepository = taskRepository;
        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional
    public TaskDto createTask(CreateTaskRequest request, User currentUser) {
        validateDueDateForCreation(request.dueDate());
        User assignee = resolveActiveAssignee(request.assignedToId());

        Task task = new Task();
        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null ? request.description().trim() : null);
        task.setAssignedTo(assignee);
        task.setCreatedBy(currentUser);
        task.setCategory(request.category() != null ? request.category().trim() : null);
        task.setPriority(request.priority());
        task.setStatus(request.status() != null ? request.status() : TaskStatus.OPEN);
        task.setDueDate(request.dueDate());

        Task saved = taskRepository.save(task);
        logActivity(saved, currentUser, "TASK_CREATED", "Task created with priority " + saved.getPriority());
        return taskMapper.toDto(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<TaskDto> searchTasks(
            User currentUser,
            String keyword,
            TaskStatus status,
            Priority priority,
            UUID assignedToId,
            Boolean overdueOnly,
            int page,
            int size,
            String sortBy,
            String sortDirection) {

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String safeSortBy = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;

        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));
        Specification<Task> spec = TaskSpecifications.buildFilter(
            currentUser, keyword, status, priority, assignedToId, overdueOnly, Instant.now()
        );

        Page<TaskDto> resultPage = taskRepository.findAll(spec, pageable).map(taskMapper::toDto);
        return new PagedResponse<>(
            resultPage.getContent(),
            resultPage.getNumber(),
            resultPage.getSize(),
            resultPage.getTotalElements(),
            resultPage.getTotalPages(),
            resultPage.isFirst(),
            resultPage.isLast()
        );
    }

    @Transactional(readOnly = true)
    public TaskDto getTaskById(UUID id, User currentUser) {
        Task task = findAccessibleTask(id, currentUser);
        return taskMapper.toDto(task);
    }

    @Transactional(readOnly = true)
    public java.util.List<TaskActivityLogDto> getTaskActivity(UUID id, User currentUser) {
        findAccessibleTask(id, currentUser);
        return activityLogRepository.findByTaskIdOrderByCreatedAtDesc(id)
            .stream()
            .map(log -> new TaskActivityLogDto(
                log.getId(),
                log.getActor().getFullName(),
                log.getAction(),
                log.getDetails(),
                log.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public TaskDto updateTask(UUID id, UpdateTaskRequest request, User currentUser) {
        Task task = findAccessibleTask(id, currentUser);
        User assignee = resolveActiveAssignee(request.assignedToId());

        TaskStatus previousStatus = task.getStatus();
        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null ? request.description().trim() : null);
        task.setAssignedTo(assignee);
        task.setCategory(request.category() != null ? request.category().trim() : null);
        task.setPriority(request.priority());
        task.setStatus(request.status());
        task.setDueDate(request.dueDate());

        Task saved = taskRepository.save(task);
        String details = previousStatus != saved.getStatus()
            ? "Status changed from " + previousStatus + " to " + saved.getStatus()
            : "Task details updated";
        logActivity(saved, currentUser, "TASK_UPDATED", details);
        return taskMapper.toDto(saved);
    }

    @Transactional
    public void deleteTask(UUID id, User currentUser) {
        Task task = findAccessibleTask(id, currentUser);
        if (!currentUser.hasPermission("TASK_DELETE_ALL") && !task.getCreatedBy().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You do not have permission to delete this task");
        }
        taskRepository.delete(task);
    }

    private Task findAccessibleTask(UUID id, User currentUser) {
        Task task = taskRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + id));
        if (!hasAccess(task, currentUser)) {
            throw new ForbiddenException("You do not have permission to access this task");
        }
        return task;
    }

    private boolean hasAccess(Task task, User currentUser) {
        if (currentUser.hasPermission("TASK_VIEW_ALL")) {
            return true;
        }
        boolean isCreator = task.getCreatedBy() != null && task.getCreatedBy().getId().equals(currentUser.getId());
        boolean isAssignee = task.getAssignedTo() != null && task.getAssignedTo().getId().equals(currentUser.getId());
        return isCreator || isAssignee;
    }

    private User resolveActiveAssignee(UUID assignedToId) {
        if (assignedToId == null) {
            return null;
        }
        User user = userRepository.findById(assignedToId)
            .orElseThrow(() -> new BadRequestException("Assigned user not found with id: " + assignedToId));
        if (!user.isActive()) {
            throw new BadRequestException("Cannot assign task to an inactive user");
        }
        return user;
    }

    private void validateDueDateForCreation(Instant dueDate) {
        if (dueDate != null && dueDate.isBefore(Instant.now().minusSeconds(60))) {
            throw new BadRequestException("Due date cannot be in the past");
        }
    }

    private void logActivity(Task task, User actor, String action, String details) {
        TaskActivityLog log = new TaskActivityLog();
        log.setTask(task);
        log.setActor(actor);
        log.setAction(action);
        log.setDetails(details);
        activityLogRepository.save(log);
    }
}
