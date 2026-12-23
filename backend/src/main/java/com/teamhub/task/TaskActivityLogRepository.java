package com.teamhub.task;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TaskActivityLogRepository extends JpaRepository<TaskActivityLog, UUID> {
    List<TaskActivityLog> findByTaskIdOrderByCreatedAtDesc(UUID taskId);
}
