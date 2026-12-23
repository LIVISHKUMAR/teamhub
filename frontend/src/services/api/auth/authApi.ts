import { axiosClient } from '../axiosClient';
import type { AuthResponse, User } from '../../../types';

export const authApi = {
  register: async (data: { fullName: string; email: string; password: string }): Promise<AuthResponse> => {
    const res = await axiosClient.post<AuthResponse>('/auth/register', data);
    return res.data;
  },
  login: async (data: { email: string; password: string }): Promise<AuthResponse> => {
    const res = await axiosClient.post<AuthResponse>('/auth/login', data);
    return res.data;
  },
  logout: async (refreshToken: string | null): Promise<void> => {
    await axiosClient.post('/auth/logout', { refreshToken });
  },
  me: async (): Promise<User> => {
    const res = await axiosClient.get<User>('/auth/me');
    return res.data;
  },
  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<void> => {
    await axiosClient.put('/auth/change-password', data);
  },
};
