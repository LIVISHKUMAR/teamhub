package com.teamhub.task;

import java.util.UUID;

public record TaskUserSummaryDto(
    UUID id,
    String fullName,
    String email
) {
}
