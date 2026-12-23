import {
  PersonAddOutlined as AddMemberIcon,
  Search as SearchIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../app/AuthContext';
import { useToast } from '../app/ToastContext';
import { extractErrorMessage } from '../services/api/axiosClient';
import { roleApi } from '../services/api/roleApi';
import { userApi } from '../services/api/userApi';
import type { Role } from '../types';
import { getAvatarColor, getInitials } from '../utils/taskFormatters';

export function TeamMembersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const canManageUsers =
    currentUser?.role === 'ADMIN' || (currentUser?.permissions?.includes('USER_MANAGE') ?? false);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<string>('');
  const [showTempPass, setShowTempPass] = useState(false);

  const teamQuery = useQuery({
    queryKey: ['users', 'team'],
    queryFn: userApi.listTeam,
  });

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: roleApi.listRoles,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { role?: Role; active?: boolean } }) =>
      userApi.update(id, payload),
    onSuccess: () => {
      showToast('Member updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Failed to update member'), 'error'),
  });

  const addMemberMutation = useMutation({
    mutationFn: userApi.create,
    onSuccess: () => {
      showToast('Team member added successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setAddOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('');
      setShowTempPass(false);
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Failed to add member'), 'error'),
  });

  const members = teamQuery.data ?? [];
  const filtered = members.filter((m) => {
    const matchesSearch =
      !search.trim() ||
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = !roleFilter || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const activeCount = members.filter((m) => m.active).length;
  const avgWorkload =
    members.length > 0
      ? Math.round(members.reduce((acc, m) => acc + m.workloadPercent, 0) / members.length)
      : 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Team Members</Typography>
          <Typography variant="body2" color="text.secondary">
            Monitor capacity, roles, and task distribution across your workspace.
          </Typography>
        </Box>
        {canManageUsers && (
          <Button variant="contained" startIcon={<AddMemberIcon />} onClick={() => setAddOpen(true)}>
            Add Member
          </Button>
        )}
      </Box>

      {/* 3 KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Total Members
              </Typography>
              <Typography variant="h4" fontWeight={800} sx={{ mt: 0.75 }}>
                {members.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Active Members
              </Typography>
              <Typography variant="h4" fontWeight={800} color="success.main" sx={{ mt: 0.75 }}>
                {activeCount}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Team Workload
              </Typography>
              <Typography variant="h4" fontWeight={800} color="primary.main" sx={{ mt: 0.75 }}>
                {avgWorkload}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Search & Role Filter */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search members by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flexGrow: 1, minWidth: 240, bgcolor: 'background.paper' }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />
        <FormControl size="small" sx={{ minWidth: 160, bgcolor: 'background.paper' }}>
          <Select displayEmpty value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | '')}>
            <MenuItem value="">All Roles</MenuItem>
            {(rolesQuery.data ?? []).map((r) => (
              <MenuItem key={r.id} value={r.name}>
                {r.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Members Table */}
      <Card>
        {teamQuery.isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : teamQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{extractErrorMessage(teamQuery.error, 'Failed to load team members')}</Alert>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Member</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Assigned</TableCell>
                  <TableCell>Completed</TableCell>
                  <TableCell>Current Workload</TableCell>
                  {canManageUsers && <TableCell align="right">Active</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((m) => {
                  const barColor =
                    m.workloadPercent >= 85 ? 'error' : m.workloadPercent >= 65 ? 'primary' : 'success';
                  return (
                    <TableRow key={m.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 32, height: 32, fontSize: '0.78rem', bgcolor: getAvatarColor(m.fullName) }}>
                            {getInitials(m.fullName)}
                          </Avatar>
                          <Typography variant="body2" fontWeight={700}>
                            {m.fullName}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>{m.email}</TableCell>
                      <TableCell>
                        {canManageUsers ? (
                          <Select
                            size="small"
                            value={m.role}
                            onChange={(e) =>
                              updateMutation.mutate({ id: m.id, payload: { role: e.target.value as Role } })
                            }
                            sx={{ height: 30, fontSize: '0.78rem' }}
                          >
                            {(rolesQuery.data ?? []).map((r) => (
                              <MenuItem key={r.id} value={r.name}>
                                {r.name}
                              </MenuItem>
                            ))}
                          </Select>
                        ) : (
                          <Chip
                            label={m.role}
                            size="small"
                            sx={{
                              bgcolor: (theme) =>
                                theme.palette.mode === 'dark'
                                  ? m.role === 'ADMIN'
                                    ? 'rgba(99, 102, 241, 0.2)'
                                    : 'rgba(59, 130, 246, 0.2)'
                                  : m.role === 'ADMIN'
                                    ? '#F1EFFF'
                                    : '#EFF6FF',
                              color: (theme) =>
                                theme.palette.mode === 'dark'
                                  ? m.role === 'ADMIN'
                                    ? '#A5B4FC'
                                    : '#60A5FA'
                                  : m.role === 'ADMIN'
                                    ? '#4F46E5'
                                    : '#2563EB',
                              fontWeight: 600,
                            }}
                          />
                        )}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{m.assignedCount}</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: 'success.main' }}>{m.completedCount}</TableCell>
                      <TableCell sx={{ minWidth: 160 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <LinearProgress
                            variant="determinate"
                            value={m.workloadPercent}
                            color={barColor}
                            sx={{ flexGrow: 1, height: 7, borderRadius: 4 }}
                          />
                          <Typography variant="caption" fontWeight={700}>
                            {m.workloadPercent}%
                          </Typography>
                        </Box>
                      </TableCell>
                      {canManageUsers && (
                        <TableCell align="right">
                          <Switch
                            size="small"
                            checked={m.active}
                            onChange={(e) =>
                              updateMutation.mutate({ id: m.id, payload: { active: e.target.checked } })
                            }
                          />
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Add Member Dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add Team Member</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
          <TextField
            label="Full Name"
            size="small"
            autoComplete="off"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <TextField
            label="Email"
            type="email"
            size="small"
            autoComplete="off"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
          />
          <TextField
            label="Temporary Password"
            type={showTempPass ? 'text' : 'password'}
            size="small"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            helperText="Minimum 8 characters (user can change it after login)"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowTempPass((prev) => !prev)}
                      aria-label="toggle temporary password visibility"
                      edge="end"
                    >
                      {showTempPass ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          <FormControl fullWidth size="small">
            <InputLabel>Select Role</InputLabel>
            <Select
              label="Select Role"
              value={newRole || (rolesQuery.data?.find((r) => r.isDefault)?.name ?? 'USER')}
              onChange={(e) => setNewRole(e.target.value)}
            >
              {(rolesQuery.data ?? []).map((r) => (
                <MenuItem key={r.id} value={r.name}>
                  {r.name} {r.isDefault ? '(Default)' : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!newName.trim() || !newEmail.trim() || newPassword.length < 8 || addMemberMutation.isPending}
            onClick={() =>
              addMemberMutation.mutate({
                fullName: newName,
                email: newEmail,
                password: newPassword,
                role: newRole || rolesQuery.data?.find((r) => r.isDefault)?.name || 'USER',
              })
            }
          >
            {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
