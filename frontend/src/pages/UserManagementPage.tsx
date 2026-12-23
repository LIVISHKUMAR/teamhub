import {
  Alert,
  Box,
  Card,
  Chip,
  CircularProgress,
  MenuItem,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../app/ToastContext';
import { extractErrorMessage } from '../services/api/axiosClient';
import { userApi } from '../services/api/userApi';
import type { Role } from '../types';
import { formatDateTime } from '../utils/dateUtils';

export function UserManagementPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const usersQuery = useQuery({
    queryKey: ['users', 'all'],
    queryFn: userApi.listAll,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { role?: Role; active?: boolean } }) =>
      userApi.update(id, payload),
    onSuccess: () => {
      showToast('User updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => {
      showToast(extractErrorMessage(err, 'Failed to update user'), 'error');
    },
  });

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        User Management
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Manage workspace users, roles, and account activation status (Admin only)
      </Typography>

      <Card>
        {usersQuery.isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : usersQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{extractErrorMessage(usersQuery.error, 'Failed to load users')}</Alert>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Full Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created At</TableCell>
                  <TableCell align="right">Active</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(usersQuery.data ?? []).map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{u.fullName}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={u.role}
                        onChange={(e) =>
                          updateMutation.mutate({ id: u.id, payload: { role: e.target.value as Role } })
                        }
                      >
                        <MenuItem value="USER">USER</MenuItem>
                        <MenuItem value="ADMIN">ADMIN</MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={u.active ? 'Active' : 'Inactive'}
                        color={u.active ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{formatDateTime(u.createdAt)}</TableCell>
                    <TableCell align="right">
                      <Switch
                        checked={u.active}
                        onChange={(e) =>
                          updateMutation.mutate({ id: u.id, payload: { active: e.target.checked } })
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}
