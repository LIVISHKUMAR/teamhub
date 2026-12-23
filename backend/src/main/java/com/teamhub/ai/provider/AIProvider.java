package com.teamhub.ai.provider;

public interface AIProvider {
    String generateResponse(String prompt);
    boolean isAvailable();
}
