package com.teamhub.task;

import com.teamhub.user.User;
import org.springframework.stereotype.Component;

@Component
public class TaskMapper {

    public TaskDto toDto(Task task) {
        if (task == null) {
            return null;
        }
        return new TaskDto(
            task.getId(),
            task.getTitle(),
            task.getDescription(),
            toUserSummary(task.getAssignedTo()),
            toUserSummary(task.getCreatedBy()),
            task.getCategory(),
            task.getPriority(),
            task.getStatus(),
            task.getDueDate(),
            task.getCreatedAt(),
            task.getUpdatedAt()
        );
    }

    private TaskUserSummaryDto toUserSummary(User user) {
        if (user == null) {
            return null;
        }
        return new TaskUserSummaryDto(user.getId(), user.getFullName(), user.getEmail());
    }
}
