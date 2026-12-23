import { axiosClient } from './axiosClient';
import type { Role, TeamMember, User } from '../../types';

export const userApi = {
  listAll: async (): Promise<User[]> => {
    const res = await axiosClient.get<User[]>('/users');
    return res.data;
  },
  listAssignable: async (): Promise<User[]> => {
    const res = await axiosClient.get<User[]>('/users/assignable');
    return res.data;
  },
  listTeam: async (): Promise<TeamMember[]> => {
    const res = await axiosClient.get<TeamMember[]>('/users/team');
    return res.data;
  },
  create: async (payload: { fullName: string; email: string; password: string; role?: Role }): Promise<User> => {
    const res = await axiosClient.post<User>('/users', payload);
    return res.data;
  },
  update: async (id: string, payload: { fullName?: string; role?: Role; active?: boolean }): Promise<User> => {
    const res = await axiosClient.put<User>(`/users/${id}`, payload);
    return res.data;
  },
};
