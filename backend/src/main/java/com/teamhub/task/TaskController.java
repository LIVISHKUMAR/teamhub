package com.teamhub.task;

import com.teamhub.common.PagedResponse;
import com.teamhub.security.CurrentUser;
import com.teamhub.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/tasks")
@Tag(name = "Tasks", description = "Core task management, search, filtering, sorting, and pagination")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping
    @Operation(summary = "Create a new task")
    public ResponseEntity<TaskDto> createTask(
            @Valid @RequestBody CreateTaskRequest request,
            @CurrentUser User currentUser) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(request, currentUser));
    }

    @GetMapping
    @Operation(summary = "List, search, filter, sort, and paginate accessible tasks")
    public ResponseEntity<PagedResponse<TaskDto>> getTasks(
            @CurrentUser User currentUser,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) UUID assignedTo,
            @RequestParam(required = false) Boolean overdueOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDirection) {
        return ResponseEntity.ok(taskService.searchTasks(
            currentUser, keyword, status, priority, assignedTo, overdueOnly, page, size, sortBy, sortDirection
        ));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get task details by ID")
    public ResponseEntity<TaskDto> getTaskById(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        return ResponseEntity.ok(taskService.getTaskById(id, currentUser));
    }

    @GetMapping("/{id}/activity")
    @Operation(summary = "Get task activity log")
    public ResponseEntity<java.util.List<TaskActivityLogDto>> getTaskActivity(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        return ResponseEntity.ok(taskService.getTaskActivity(id, currentUser));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing task")
    public ResponseEntity<TaskDto> updateTask(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTaskRequest request,
            @CurrentUser User currentUser) {
        return ResponseEntity.ok(taskService.updateTask(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a task")
    public ResponseEntity<Void> deleteTask(
            @PathVariable UUID id,
            @CurrentUser User currentUser) {
        taskService.deleteTask(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
