import {
  Add as AddIcon,
  AutoAwesome as AiIcon,
  DeleteOutline as DeleteIcon,
  VerifiedUserOutlined as ShieldIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../app/AuthContext';
import { useThemeMode } from '../app/ThemeModeContext';
import { useToast } from '../app/ToastContext';
import { aiApi } from '../services/api/ai/aiApi';
import { authApi } from '../services/api/auth/authApi';
import { extractErrorMessage } from '../services/api/axiosClient';
import { roleApi } from '../services/api/roleApi';
import type { RoleDto } from '../types';

export function SettingsPage() {
  const { user } = useAuth();
  const { mode, setMode } = useThemeMode();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const canManageRoles =
    user?.role === 'ADMIN' || (user?.permissions?.includes('ROLE_MANAGE') ?? false);

  const [tab, setTab] = useState(3); // Default to AI Configuration
  const [aiSuggestionsEnabled, setAiSuggestionsEnabled] = useState(true);
  const [aiSummariesEnabled, setAiSummariesEnabled] = useState(true);
  const [responsePref, setResponsePref] = useState('Concise & Actionable');

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Create custom role state
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRoleDefault, setNewRoleDefault] = useState(false);
  const [newRolePerms, setNewRolePerms] = useState<string[]>(['TASK_CREATE', 'USER_VIEW', 'AI_USE']);

  const aiStatusQuery = useQuery({
    queryKey: ['ai', 'status'],
    queryFn: aiApi.getStatus,
  });

  const rolesQuery = useQuery({
    queryKey: ['roles'],
    queryFn: roleApi.listRoles,
  });

  const permissionsQuery = useQuery({
    queryKey: ['permissions'],
    queryFn: roleApi.listPermissions,
  });

  const changePasswordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      showToast('Password updated successfully', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError(null);
    },
    onError: (err) => setPasswordError(extractErrorMessage(err, 'Failed to change password')),
  });

  const createRoleMutation = useMutation({
    mutationFn: roleApi.createRole,
    onSuccess: () => {
      showToast('Role created successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setCreateRoleOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
      setNewRoleDefault(false);
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Failed to create role'), 'error'),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { isDefault?: boolean; permissions?: string[] } }) =>
      roleApi.updateRole(id, payload),
    onSuccess: () => {
      showToast('Role permissions updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Failed to update role'), 'error'),
  });

  const deleteRoleMutation = useMutation({
    mutationFn: roleApi.deleteRole,
    onSuccess: () => {
      showToast('Role deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Failed to delete role'), 'error'),
  });

  const handleTogglePermission = (role: RoleDto, permName: string) => {
    const exists = role.permissions.includes(permName);
    const nextPerms = exists
      ? role.permissions.filter((p) => p !== permName)
      : [...role.permissions, permName];
    updateRoleMutation.mutate({ id: role.id, payload: { permissions: nextPerms } });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword || newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match');
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const connected = aiStatusQuery.data?.connected ?? false;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
        Manage your profile, password, notifications, appearance, AI configuration, and dynamic RBAC roles.
      </Typography>

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: '1px solid', borderColor: 'divider', mb: 3 }}
      >
        <Tab label="Profile Settings" />
        <Tab label="Notifications" />
        <Tab label="Appearance" />
        <Tab label="AI Configuration" />
        <Tab label="Roles & Permissions" />
      </Tabs>

      {tab === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Your Profile
              </Typography>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField label="Full Name" fullWidth size="small" value={user?.fullName ?? ''} disabled />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField label="Email" fullWidth size="small" value={user?.email ?? ''} disabled />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField label="Role" fullWidth size="small" value={user?.role ?? ''} disabled />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Change Password
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Update your password anytime. If you signed in with a temporary password, set a new personal password here.
              </Typography>

              {passwordError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {passwordError}
                </Alert>
              )}

              <Box component="form" onSubmit={handleChangePassword} sx={{ maxWidth: 460 }}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      label="Current Password"
                      type={showCurrentPass ? 'text' : 'password'}
                      fullWidth
                      size="small"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() => setShowCurrentPass((p) => !p)}
                                aria-label="toggle current password visibility"
                              >
                                {showCurrentPass ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="New Password"
                      type={showNewPass ? 'text' : 'password'}
                      fullWidth
                      size="small"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      helperText="Minimum 8 characters"
                      slotProps={{
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() => setShowNewPass((p) => !p)}
                                aria-label="toggle new password visibility"
                              >
                                {showNewPass ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Confirm New Password"
                      type={showNewPass ? 'text' : 'password'}
                      fullWidth
                      size="small"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={changePasswordMutation.isPending || !currentPassword || !newPassword}
                    >
                      {changePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Box>
      )}

      {tab === 1 && (
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              Notification Preferences
            </Typography>
            <FormControlLabel control={<Switch defaultChecked />} label="Overdue task alerts" />
            <Divider sx={{ my: 1.5 }} />
            <FormControlLabel control={<Switch defaultChecked />} label="Task assignment updates" />
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              Appearance Theme
            </Typography>
            <RadioGroup row value={mode} onChange={(e) => setMode(e.target.value as 'light' | 'dark')}>
              <FormControlLabel value="light" control={<Radio />} label="Light Mode" />
              <FormControlLabel value="dark" control={<Radio />} label="Dark Mode" />
            </RadioGroup>
          </CardContent>
        </Card>
      )}

      {tab === 3 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AiIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                  <Typography variant="subtitle1" fontWeight={700}>
                    AI Provider &amp; Model Status
                  </Typography>
                </Box>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.75,
                    px: 1.5,
                    py: 0.4,
                    borderRadius: '999px',
                    bgcolor: connected ? '#ECFDF5' : '#FEF2F2',
                    color: connected ? '#15803D' : '#DC2626',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: connected ? '#16A34A' : '#DC2626',
                    }}
                  />
                  {connected ? 'Connected' : 'Disconnected'}
                </Box>
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      AI Provider
                    </Typography>
                    <Typography variant="body1" fontWeight={700}>
                      {aiStatusQuery.data?.provider ?? 'Ollama Local Gateway'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Active Model
                    </Typography>
                    <Typography variant="body1" fontWeight={700}>
                      {aiStatusQuery.data?.model ?? 'qwen2.5:1.5b'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                AI Feature Controls
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
                <Box>
                  <Typography variant="body2" fontWeight={700}>
                    Task Creation Suggestions
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Recommend priority, complexity, and effort estimates while drafting tasks.
                  </Typography>
                </Box>
                <Switch checked={aiSuggestionsEnabled} onChange={(e) => setAiSuggestionsEnabled(e.target.checked)} />
              </Box>

              <Divider />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
                <Box>
                  <Typography variant="body2" fontWeight={700}>
                    AI Task Summaries
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Generate structured task breakdowns on the Task Details page.
                  </Typography>
                </Box>
                <Switch checked={aiSummariesEnabled} onChange={(e) => setAiSummariesEnabled(e.target.checked)} />
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Typography variant="caption" fontWeight={600} display="block" sx={{ mb: 0.75 }}>
                Response Preference
              </Typography>
              <FormControl size="small" sx={{ minWidth: 260 }}>
                <Select value={responsePref} onChange={(e) => setResponsePref(e.target.value)}>
                  <MenuItem value="Concise & Actionable">Concise &amp; Actionable</MenuItem>
                  <MenuItem value="Detailed Technical Breakdown">Detailed Technical Breakdown</MenuItem>
                </Select>
              </FormControl>
            </CardContent>
          </Card>

          <Card
            sx={{
              bgcolor: mode === 'dark' ? 'rgba(82, 70, 229, 0.16)' : 'rgba(245, 243, 255, 0.92)',
              borderColor: mode === 'dark' ? 'rgba(129, 140, 248, 0.35)' : '#DDD6FE',
            }}
          >
            <CardContent sx={{ p: 2.5, display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
              <ShieldIcon sx={{ color: mode === 'dark' ? 'primary.light' : 'primary.main', mt: 0.25 }} />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} color={mode === 'dark' ? '#E0E7FF' : '#1E1B4B'} gutterBottom>
                  AI Privacy &amp; Governance
                </Typography>
                <Typography variant="body2" color={mode === 'dark' ? '#CBD5E1' : '#475569'}>
                  Your workspace task data is processed strictly within your local Docker network (Ollama) and is never sent to external cloud models. Credentials are managed server-side.
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>
      )}

      {tab === 4 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6">Dynamic Roles &amp; Permissions</Typography>
              <Typography variant="body2" color="text.secondary">
                Configure workspace roles, granular permissions, and the default role assigned on registration.
              </Typography>
            </Box>
            {canManageRoles && (
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateRoleOpen(true)}>
                Create Role
              </Button>
            )}
          </Box>

          {(rolesQuery.data ?? []).map((role) => (
            <Card key={role.id}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {role.name}
                    </Typography>
                    {role.isDefault && (
                      <Chip label="Default Registration Role" size="small" color="primary" />
                    )}
                    {role.systemRole && (
                      <Chip label="System" size="small" variant="outlined" />
                    )}
                  </Box>

                  {canManageRoles && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {!role.isDefault && (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => updateRoleMutation.mutate({ id: role.id, payload: { isDefault: true } })}
                        >
                          Set as Default
                        </Button>
                      )}
                      {!role.systemRole && !role.isDefault && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => deleteRoleMutation.mutate(role.id)}
                          aria-label={`delete ${role.name}`}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  )}
                </Box>

                {role.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {role.description}
                  </Typography>
                )}

                <Grid container spacing={1}>
                  {(permissionsQuery.data ?? []).map((perm) => {
                    const checked = role.permissions.includes(perm.name);
                    return (
                      <Grid key={perm.id} size={{ xs: 12, sm: 6, md: 4 }}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              size="small"
                              checked={checked}
                              disabled={!canManageRoles || role.name === 'ADMIN'}
                              onChange={() => handleTogglePermission(role, perm.name)}
                            />
                          }
                          label={
                            <Box>
                              <Typography variant="caption" fontWeight={700} display="block">
                                {perm.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                                {perm.description}
                              </Typography>
                            </Box>
                          }
                        />
                      </Grid>
                    );
                  })}
                </Grid>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* Create Custom Role Dialog */}
      <Dialog open={createRoleOpen} onClose={() => setCreateRoleOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Custom Role</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
          <TextField
            label="Role Name"
            size="small"
            placeholder="e.g., QA_LEAD"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
          />
          <TextField
            label="Description"
            size="small"
            placeholder="Describe what this role can do"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
          />
          <FormControlLabel
            control={<Checkbox checked={newRoleDefault} onChange={(e) => setNewRoleDefault(e.target.checked)} />}
            label="Set as default role for new registrations"
          />
          <Divider />
          <Typography variant="caption" fontWeight={700}>
            Permissions
          </Typography>
          <Grid container spacing={1}>
            {(permissionsQuery.data ?? []).map((perm) => (
              <Grid key={perm.id} size={{ xs: 12, sm: 6 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={newRolePerms.includes(perm.name)}
                      onChange={(e) =>
                        setNewRolePerms((prev) =>
                          e.target.checked ? [...prev, perm.name] : prev.filter((p) => p !== perm.name)
                        )
                      }
                    />
                  }
                  label={<Typography variant="caption" fontWeight={600}>{perm.name}</Typography>}
                />
              </Grid>
            ))}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateRoleOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!newRoleName.trim() || createRoleMutation.isPending}
            onClick={() =>
              createRoleMutation.mutate({
                name: newRoleName,
                description: newRoleDesc,
                isDefault: newRoleDefault,
                permissions: newRolePerms,
              })
            }
          >
            {createRoleMutation.isPending ? 'Creating...' : 'Create Role'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
