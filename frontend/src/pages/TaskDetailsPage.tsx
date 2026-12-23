import {
  ArrowBack as BackIcon,
  AutoAwesome as AiIcon,
  DeleteOutline as DeleteIcon,
  EditOutlined as EditIcon,
  Refresh as RefreshIcon,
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
  Grid2 as Grid,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '../components/common/TaskBadges';
import { aiApi } from '../services/api/ai/aiApi';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';
import type { TaskSummaryResponse } from '../types';
import { formatDateOnly, formatDateTime, isTaskOverdue } from '../utils/dateUtils';
import { formatTaskCode, getAvatarColor, getInitials } from '../utils/taskFormatters';

export function TaskDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summary, setSummary] = useState<TaskSummaryResponse | null>(null);

  const taskQuery = useQuery({
    queryKey: ['task', id],
    queryFn: () => taskApi.getById(id!),
    enabled: !!id,
  });

  const activityQuery = useQuery({
    queryKey: ['task', id, 'activity'],
    queryFn: () => taskApi.getActivity(id!),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => taskApi.delete(id!),
    onSuccess: () => {
      showToast('Task deleted successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['sidebar-counts'] });
      navigate('/tasks');
    },
    onError: (err) => {
      showToast(extractErrorMessage(err, 'Failed to delete task'), 'error');
      setConfirmDelete(false);
    },
  });

  const handleGenerateSummary = async () => {
    if (!id) return;
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await aiApi.summarizeTask(id);
      if (!res.aiAvailable) {
        setSummaryError(res.message || 'AI summary service is currently unavailable.');
        setSummary(null);
      } else {
        setSummary(res);
      }
    } catch (err) {
      setSummaryError(extractErrorMessage(err, 'Failed to generate AI summary.'));
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  };

  if (taskQuery.isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (taskQuery.isError || !taskQuery.data) {
    return <Alert severity="error">{extractErrorMessage(taskQuery.error, 'Task not found')}</Alert>;
  }

  const task = taskQuery.data;
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const code = formatTaskCode(task.id);

  return (
    <Box>
      {/* Top Action Bar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            color="inherit"
            size="small"
            startIcon={<BackIcon fontSize="small" />}
            onClick={() => navigate('/tasks')}
            sx={{ color: 'text.secondary' }}
          >
            All Tasks
          </Button>
          <Typography variant="body2" color="text.secondary">
            /
          </Typography>
          <Typography variant="body2" fontWeight={700}>
            {code}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.25 }}>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<EditIcon fontSize="small" />}
            onClick={() => navigate(`/tasks/${task.id}/edit`)}
            sx={{ bgcolor: 'background.paper', borderColor: 'divider' }}
          >
            Edit Task
          </Button>
          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<DeleteIcon fontSize="small" />}
            onClick={() => setConfirmDelete(true)}
            sx={{
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(239, 68, 68, 0.14)' : '#FEF2F2'),
              borderColor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(248, 113, 113, 0.4)' : '#FECACA'),
            }}
          >
            Delete
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2.5}>
        {/* Left Column */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            {/* Main Task Card */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Chip label={code} size="small" sx={{ fontWeight: 700, bgcolor: 'action.hover' }} />
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                  {task.category && <Chip label={task.category} size="small" variant="outlined" />}
                </Box>

                <Typography variant="h4" gutterBottom>
                  {task.title}
                </Typography>

                <Typography variant="caption" fontWeight={600} color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                  Description
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                  {task.description || 'No description provided.'}
                </Typography>
              </CardContent>
            </Card>

            {/* AI Task Summary Card */}
            <Card
              sx={{
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(82, 70, 229, 0.14)' : '#F5F3FF'),
                borderColor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(129, 140, 248, 0.32)' : '#DDD6FE',
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AiIcon sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#A5B4FC' : 'primary.main'), fontSize: 20 }} />
                    <Typography
                      variant="subtitle1"
                      fontWeight={700}
                      sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#E0E7FF' : '#1E1B4B') }}
                    >
                      AI Task Summary
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={
                      summaryLoading ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon fontSize="small" />
                    }
                    onClick={handleGenerateSummary}
                    disabled={summaryLoading}
                  >
                    {summaryLoading ? 'Generating...' : 'Generate Summary'}
                  </Button>
                </Box>

                {summaryError && (
                  <Alert severity="warning" sx={{ mb: 1 }}>
                    {summaryError}
                  </Alert>
                )}

                {!summary && !summaryError && !summaryLoading && (
                  <Typography variant="body2" color="text.secondary">
                    Click &ldquo;Generate Summary&rdquo; to analyze this task with Ollama AI and produce a structured breakdown.
                  </Typography>
                )}

                {summary && (
                  <Grid container spacing={1.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.72)' : '#FFFFFF'),
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                          height: '100%',
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary.main" display="block" gutterBottom>
                          What needs to be done
                        </Typography>
                        <Typography variant="body2" color="text.primary">
                          {summary.whatNeedsToBeDone}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.72)' : '#FFFFFF'),
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                          height: '100%',
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary.main" display="block" gutterBottom>
                          Why it is required
                        </Typography>
                        <Typography variant="body2" color="text.primary">
                          {summary.whyRequired}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.72)' : '#FFFFFF'),
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                          height: '100%',
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary.main" display="block" gutterBottom>
                          Important activities
                        </Typography>
                        <Typography variant="body2" color="text.primary">
                          {summary.importantActivities.length > 0
                            ? summary.importantActivities.join(' • ')
                            : 'Execute task checklist and verify.'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.72)' : '#FFFFFF'),
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                          height: '100%',
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary.main" display="block" gutterBottom>
                          Expected outcome
                        </Typography>
                        <Typography variant="body2" color="text.primary">
                          {summary.expectedOutcome}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                )}
              </CardContent>
            </Card>

            {/* Activity Card */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  Activity
                </Typography>
                {activityQuery.isLoading ? (
                  <CircularProgress size={20} />
                ) : (activityQuery.data ?? []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No activity recorded yet.
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75, mt: 1.5 }}>
                    {(activityQuery.data ?? []).map((item) => (
                      <Box
                        key={item.id}
                        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <Avatar
                            sx={{
                              width: 26,
                              height: 26,
                              fontSize: '0.68rem',
                              bgcolor: getAvatarColor(item.actorName),
                            }}
                          >
                            {getInitials(item.actorName)}
                          </Avatar>
                          <Typography variant="body2">
                            <strong>{item.actorName}</strong> {item.details || item.action}
                          </Typography>
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                          {formatDateTime(item.createdAt)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>
        </Grid>

        {/* Right Column: Details */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2.5 }}>
                Details
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Status
                  </Typography>
                  <StatusBadge status={task.status} />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Priority
                  </Typography>
                  <PriorityBadge priority={task.priority} />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Assignee
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar
                      sx={{
                        width: 24,
                        height: 24,
                        fontSize: '0.68rem',
                        bgcolor: getAvatarColor(task.assignedTo?.fullName),
                      }}
                    >
                      {getInitials(task.assignedTo?.fullName)}
                    </Avatar>
                    <Typography variant="body2" fontWeight={600}>
                      {task.assignedTo ? task.assignedTo.fullName : 'Unassigned'}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Due Date
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color={overdue ? 'error.main' : 'text.primary'}>
                    {formatDateOnly(task.dueDate)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Created By
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar
                      sx={{
                        width: 24,
                        height: 24,
                        fontSize: '0.68rem',
                        bgcolor: getAvatarColor(task.createdBy.fullName),
                      }}
                    >
                      {getInitials(task.createdBy.fullName)}
                    </Avatar>
                    <Typography variant="body2" fontWeight={600}>
                      {task.createdBy.fullName}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Created At
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatDateOnly(task.createdAt)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Updated At
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatDateOnly(task.updatedAt)}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${task.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
        onCancel={() => setConfirmDelete(false)}
      />
    </Box>
  );
}
