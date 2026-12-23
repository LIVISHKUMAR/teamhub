package com.teamhub.ai.service;

import com.teamhub.ai.dto.*;
import com.teamhub.user.User;

public interface AIService {
    TaskSuggestionResponse suggestTask(TaskSuggestionRequest request);
    TaskSummaryResponse summarizeTask(TaskSummaryRequest request, User currentUser);
    NaturalLanguageSearchResponse searchTasks(NaturalLanguageSearchRequest request, User currentUser);
}
