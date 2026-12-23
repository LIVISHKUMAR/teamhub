import { axiosClient } from '../axiosClient';
import type { CreateTaskPayload, PagedResponse, Task, TaskActivityLog, TaskFilterParams, UpdateTaskPayload } from '../../../types';

export const taskApi = {
  list: async (params: TaskFilterParams): Promise<PagedResponse<Task>> => {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params.keyword) cleanParams.keyword = params.keyword;
    if (params.status) cleanParams.status = params.status;
    if (params.priority) cleanParams.priority = params.priority;
    if (params.assignedTo) cleanParams.assignedTo = params.assignedTo;
    if (params.overdueOnly) cleanParams.overdueOnly = params.overdueOnly;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
    if (params.sortBy) cleanParams.sortBy = params.sortBy;
    if (params.sortDirection) cleanParams.sortDirection = params.sortDirection;

    const res = await axiosClient.get<PagedResponse<Task>>('/tasks', { params: cleanParams });
    return res.data;
  },
  getById: async (id: string): Promise<Task> => {
    const res = await axiosClient.get<Task>(`/tasks/${id}`);
    return res.data;
  },
  getActivity: async (id: string): Promise<TaskActivityLog[]> => {
    const res = await axiosClient.get<TaskActivityLog[]>(`/tasks/${id}/activity`);
    return res.data;
  },
  create: async (payload: CreateTaskPayload): Promise<Task> => {
    const res = await axiosClient.post<Task>('/tasks', payload);
    return res.data;
  },
  update: async (id: string, payload: UpdateTaskPayload): Promise<Task> => {
    const res = await axiosClient.put<Task>(`/tasks/${id}`, payload);
    return res.data;
  },
  delete: async (id: string): Promise<void> => {
    await axiosClient.delete(`/tasks/${id}`);
  },
};
