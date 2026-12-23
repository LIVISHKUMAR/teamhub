package com.teamhub.dashboard;

public record CompletionOverviewPointDto(
    String dateLabel,
    long completed,
    long created
) {
}
