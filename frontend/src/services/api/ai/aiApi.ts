import { axiosClient } from '../axiosClient';
import type {
  AIStatusResponse,
  NaturalLanguageSearchResponse,
  TaskSuggestionResponse,
  TaskSummaryResponse,
} from '../../../types';

export const aiApi = {
  getStatus: async (): Promise<AIStatusResponse> => {
    const res = await axiosClient.get<AIStatusResponse>('/ai/status');
    return res.data;
  },
  suggestTask: async (payload: { title: string; description: string }): Promise<TaskSuggestionResponse> => {
    const res = await axiosClient.post<TaskSuggestionResponse>('/ai/task-suggestions', payload);
    return res.data;
  },
  summarizeTask: async (taskId: string): Promise<TaskSummaryResponse> => {
    const res = await axiosClient.post<TaskSummaryResponse>('/ai/task-summary', { taskId });
    return res.data;
  },
  searchTasks: async (query: string): Promise<NaturalLanguageSearchResponse> => {
    const res = await axiosClient.post<NaturalLanguageSearchResponse>('/ai/task-search', { query });
    return res.data;
  },
};
