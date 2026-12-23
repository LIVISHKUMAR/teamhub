import { axiosClient } from './axiosClient';
import type { CompletionOverviewPoint, DashboardSummary, DistributionItem, Task } from '../../types';

export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const res = await axiosClient.get<DashboardSummary>('/dashboard/summary');
    return res.data;
  },
  getPriorityDistribution: async (): Promise<DistributionItem[]> => {
    const res = await axiosClient.get<DistributionItem[]>('/dashboard/priority-distribution');
    return res.data;
  },
  getStatusDistribution: async (): Promise<DistributionItem[]> => {
    const res = await axiosClient.get<DistributionItem[]>('/dashboard/status-distribution');
    return res.data;
  },
  getRecentTasks: async (): Promise<Task[]> => {
    const res = await axiosClient.get<Task[]>('/dashboard/recent-tasks');
    return res.data;
  },
  getOverdueTasks: async (): Promise<Task[]> => {
    const res = await axiosClient.get<Task[]>('/dashboard/overdue-tasks');
    return res.data;
  },
  getCompletionOverview: async (days = 7): Promise<CompletionOverviewPoint[]> => {
    const res = await axiosClient.get<CompletionOverviewPoint[]>('/dashboard/completion-overview', {
      params: { days },
    });
    return res.data;
  },
};
