import { axiosClient } from './axiosClient';
import type { PermissionDto, RoleDto } from '../../types';

export const roleApi = {
  listPermissions: async (): Promise<PermissionDto[]> => {
    const res = await axiosClient.get<PermissionDto[]>('/permissions');
    return res.data;
  },
  listRoles: async (): Promise<RoleDto[]> => {
    const res = await axiosClient.get<RoleDto[]>('/roles');
    return res.data;
  },
  createRole: async (payload: {
    name: string;
    description?: string;
    isDefault: boolean;
    permissions: string[];
  }): Promise<RoleDto> => {
    const res = await axiosClient.post<RoleDto>('/roles', payload);
    return res.data;
  },
  updateRole: async (
    id: string,
    payload: { description?: string; isDefault?: boolean; permissions?: string[] }
  ): Promise<RoleDto> => {
    const res = await axiosClient.put<RoleDto>(`/roles/${id}`, payload);
    return res.data;
  },
  deleteRole: async (id: string): Promise<void> => {
    await axiosClient.delete(`/roles/${id}`);
  },
};
