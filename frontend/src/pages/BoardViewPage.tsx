import { Add as AddIcon } from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useThemeMode } from '../app/ThemeModeContext';
import { useToast } from '../app/ToastContext';
import { PriorityBadge } from '../components/common/TaskBadges';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';
import { userApi } from '../services/api/userApi';
import type { PagedResponse, Priority, Task, TaskStatus } from '../types';
import { formatDateOnly, isTaskOverdue } from '../utils/dateUtils';
import { formatTaskCode, getAvatarColor, getInitials } from '../utils/taskFormatters';

export function BoardViewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mode } = useThemeMode();
  const { showToast } = useToast();
  const outletCtx = useOutletContext<{ openCreateModal?: () => void } | null>();

  const [keyword, setKeyword] = useState('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [assignedTo, setAssignedTo] = useState('');
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const boardQueryKey = ['tasks', 'board', keyword, priority, assignedTo] as const;

  const tasksQuery = useQuery({
    queryKey: boardQueryKey,
    queryFn: () =>
      taskApi.list({ keyword, priority, assignedTo, page: 0, size: 100, sortBy: 'dueDate', sortDirection: 'ASC' }),
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: userApi.listAssignable,
  });

  const moveMutation = useMutation({
    mutationFn: ({ task, nextStatus }: { task: Task; nextStatus: TaskStatus }) =>
      taskApi.update(task.id, {
        title: task.title,
        description: task.description ?? undefined,
        assignedToId: task.assignedTo?.id ?? null,
        category: task.category ?? undefined,
        priority: task.priority,
        status: nextStatus,
        dueDate: task.dueDate,
      }),
    onMutate: async ({ task, nextStatus }) => {
      await queryClient.cancelQueries({ queryKey: boardQueryKey });
      const previous = queryClient.getQueryData<PagedResponse<Task>>(boardQueryKey);
      if (previous) {
        queryClient.setQueryData<PagedResponse<Task>>(boardQueryKey, {
          ...previous,
          content: previous.content.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)),
        });
      }
      return { previous };
    },
    onSuccess: () => {
      showToast('Task status updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(boardQueryKey, context.previous);
      }
      showToast(extractErrorMessage(err, 'Failed to move task'), 'error');
    },
  });

  if (tasksQuery.isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (tasksQuery.isError) {
    return <Alert severity="error">{extractErrorMessage(tasksQuery.error, 'Failed to load board')}</Alert>;
  }

  const allTasks = tasksQuery.data?.content ?? [];
  const overdueTasks = allTasks.filter((t) => isTaskOverdue(t.dueDate, t.status));
  const overdueIds = new Set(overdueTasks.map((t) => t.id));

  const columns: { key: string; title: string; dot: string; targetStatus?: TaskStatus; items: Task[] }[] = [
    {
      key: 'OPEN',
      title: 'Open',
      dot: '#2563EB',
      targetStatus: 'OPEN',
      items: allTasks.filter((t) => t.status === 'OPEN' && !overdueIds.has(t.id)),
    },
    {
      key: 'IN_PROGRESS',
      title: 'In Progress',
      dot: '#EA580C',
      targetStatus: 'IN_PROGRESS',
      items: allTasks.filter((t) => t.status === 'IN_PROGRESS' && !overdueIds.has(t.id)),
    },
    {
      key: 'COMPLETED',
      title: 'Completed',
      dot: '#16A34A',
      targetStatus: 'COMPLETED',
      items: allTasks.filter((t) => t.status === 'COMPLETED'),
    },
    {
      key: 'OVERDUE',
      title: 'Overdue',
      dot: '#DC2626',
      items: overdueTasks,
    },
  ];

  const handleDropOnColumn = (e: React.DragEvent, targetStatus?: TaskStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    if (!targetStatus) return;

    const droppedId = e.dataTransfer.getData('text/plain') || draggingTaskId;
    setDraggingTaskId(null);
    if (!droppedId) return;

    const found = allTasks.find((t) => t.id === droppedId);
    if (found && found.status !== targetStatus) {
      moveMutation.mutate({ task: found, nextStatus: targetStatus });
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Board View</Typography>
          <Typography variant="body2" color="text.secondary">
            Track sprint progress across workflow stages. Drag cards between Open, In Progress, and Completed.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Filter cards..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            sx={{ width: 170, bgcolor: 'background.paper' }}
          />
          <FormControl size="small" sx={{ minWidth: 130, bgcolor: 'background.paper' }}>
            <Select displayEmpty value={priority} onChange={(e) => setPriority(e.target.value as Priority | '')}>
              <MenuItem value="">All Priorities</MenuItem>
              <MenuItem value="LOW">Low</MenuItem>
              <MenuItem value="MEDIUM">Medium</MenuItem>
              <MenuItem value="HIGH">High</MenuItem>
              <MenuItem value="CRITICAL">Critical</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 140, bgcolor: 'background.paper' }}>
            <Select displayEmpty value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <MenuItem value="">All Assignees</MenuItem>
              {(usersQuery.data ?? []).map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.fullName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => (outletCtx?.openCreateModal ? outletCtx.openCreateModal() : navigate('/tasks/new'))}
          >
            Add Task
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2}>
        {columns.map((col) => {
          const isDropTarget = Boolean(col.targetStatus) && dragOverCol === col.key;
          return (
            <Grid key={col.key} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Box
                data-testid={`board-col-${col.key}`}
                onDragEnter={(e) => {
                  if (col.targetStatus) {
                    e.preventDefault();
                    setDragOverCol(col.key);
                  }
                }}
                onDragOver={(e) => {
                  if (col.targetStatus) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverCol !== col.key) setDragOverCol(col.key);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverCol((prev) => (prev === col.key ? null : prev));
                  }
                }}
                onDrop={(e) => handleDropOnColumn(e, col.targetStatus)}
                sx={{
                  p: 1.5,
                  borderRadius: 3,
                  bgcolor: isDropTarget
                    ? mode === 'dark'
                      ? 'rgba(82, 70, 229, 0.18)'
                      : 'rgba(82, 70, 229, 0.08)'
                    : mode === 'dark'
                      ? 'rgba(15, 23, 42, 0.6)'
                      : 'rgba(241, 245, 249, 0.82)',
                  backdropFilter: 'blur(8px)',
                  border: isDropTarget ? '2px dashed #5246E5' : '1px solid',
                  borderColor: isDropTarget ? '#5246E5' : 'divider',
                  minHeight: 460,
                  height: '100%',
                  transition: 'background-color 0.15s ease, border-color 0.15s ease',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 0.5, mb: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: col.dot }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      {col.title}
                    </Typography>
                  </Box>
                  <Chip
                    label={col.items.length}
                    size="small"
                    sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, bgcolor: 'background.paper' }}
                  />
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {col.items.length === 0 ? (
                    <Typography variant="caption" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
                      {col.targetStatus ? 'Drop a task here' : 'No overdue tasks'}
                    </Typography>
                  ) : (
                    col.items.map((task) => {
                      const overdue = isTaskOverdue(task.dueDate, task.status);
                      const isDragging = draggingTaskId === task.id;
                      return (
                        <Card
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggingTaskId(task.id);
                          }}
                          onDragEnd={() => {
                            setDraggingTaskId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => {
                            if (!draggingTaskId) navigate(`/tasks/${task.id}`);
                          }}
                          sx={{
                            cursor: isDragging ? 'grabbing' : 'grab',
                            userSelect: 'none',
                            opacity: isDragging ? 0.55 : 1,
                            transition: 'transform 0.12s ease, opacity 0.12s ease',
                            '&:hover': { transform: 'translateY(-2px)' },
                          }}
                        >
                          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                {formatTaskCode(task.id)}
                              </Typography>
                              <PriorityBadge priority={task.priority} />
                            </Box>

                            <Typography variant="body2" fontWeight={700} sx={{ mb: 0.75 }}>
                              {task.title}
                            </Typography>

                            {task.description && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  mb: 1.5,
                                }}
                              >
                                {task.description}
                              </Typography>
                            )}

                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Chip
                                label={task.category || 'General'}
                                size="small"
                                variant="outlined"
                                sx={{ height: 22, fontSize: '0.7rem' }}
                              />
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: overdue ? 'error.main' : 'text.secondary',
                                    fontWeight: overdue ? 600 : 400,
                                  }}
                                >
                                  {task.dueDate ? formatDateOnly(task.dueDate) : ''}
                                </Typography>
                                <Avatar
                                  sx={{
                                    width: 22,
                                    height: 22,
                                    fontSize: '0.65rem',
                                    bgcolor: getAvatarColor(task.assignedTo?.fullName),
                                  }}
                                >
                                  {getInitials(task.assignedTo?.fullName)}
                                </Avatar>
                              </Box>
                            </Box>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </Box>
              </Box>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
