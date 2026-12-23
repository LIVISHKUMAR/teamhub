package com.teamhub.task;

import com.teamhub.user.User;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.UUID;

public final class TaskSpecifications {

    private TaskSpecifications() {
    }

    public static Specification<Task> accessibleBy(User user) {
        return (root, query, cb) -> {
            if (user.hasPermission("TASK_VIEW_ALL")) {
                return cb.conjunction();
            }
            return cb.or(
                cb.equal(root.get("createdBy").get("id"), user.getId()),
                cb.equal(root.get("assignedTo").get("id"), user.getId())
            );
        };
    }

    public static Specification<Task> hasKeyword(String keyword) {
        return (root, query, cb) -> {
            if (!StringUtils.hasText(keyword)) {
                return cb.conjunction();
            }
            String pattern = "%" + keyword.trim().toLowerCase() + "%";
            return cb.or(
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern)
            );
        };
    }

    public static Specification<Task> hasStatus(TaskStatus status) {
        return (root, query, cb) -> status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
    }

    public static Specification<Task> hasPriority(Priority priority) {
        return (root, query, cb) -> priority == null ? cb.conjunction() : cb.equal(root.get("priority"), priority);
    }

    public static Specification<Task> assignedTo(UUID assignedToId) {
        return (root, query, cb) -> assignedToId == null
            ? cb.conjunction()
            : cb.equal(root.get("assignedTo").get("id"), assignedToId);
    }

    public static Specification<Task> isOverdue(Boolean overdueOnly, Instant now) {
        return (root, query, cb) -> {
            if (overdueOnly == null || !overdueOnly) {
                return cb.conjunction();
            }
            return cb.and(
                cb.isNotNull(root.get("dueDate")),
                cb.lessThan(root.get("dueDate"), now),
                cb.notEqual(root.get("status"), TaskStatus.COMPLETED)
            );
        };
    }

    public static Specification<Task> buildFilter(
            User currentUser,
            String keyword,
            TaskStatus status,
            Priority priority,
            UUID assignedToId,
            Boolean overdueOnly,
            Instant now) {
        return Specification.where(accessibleBy(currentUser))
            .and(hasKeyword(keyword))
            .and(hasStatus(status))
            .and(hasPriority(priority))
            .and(assignedTo(assignedToId))
            .and(isOverdue(overdueOnly, now));
    }
}
