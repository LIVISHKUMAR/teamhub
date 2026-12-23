import { Add as AddIcon, ChevronLeft as PrevIcon, ChevronRight as NextIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid2 as Grid,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type DragEvent } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useThemeMode } from '../app/ThemeModeContext';
import { useToast } from '../app/ToastContext';
import { PriorityBadge } from '../components/common/TaskBadges';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';
import type { PagedResponse, Priority, Task } from '../types';
import { formatDateOnly } from '../utils/dateUtils';
import { formatTaskCode } from '../utils/taskFormatters';

const CHIP_STYLES_LIGHT: Record<Priority, { bg: string; color: string }> = {
  CRITICAL: { bg: '#FEF2F2', color: '#DC2626' },
  HIGH: { bg: '#FFF7ED', color: '#C2410C' },
  MEDIUM: { bg: '#EFF6FF', color: '#2563EB' },
  LOW: { bg: '#F1F5F9', color: '#475569' },
};

const CHIP_STYLES_DARK: Record<Priority, { bg: string; color: string }> = {
  CRITICAL: { bg: 'rgba(239, 68, 68, 0.18)', color: '#FCA5A5' },
  HIGH: { bg: 'rgba(249, 115, 22, 0.18)', color: '#FDBA74' },
  MEDIUM: { bg: 'rgba(59, 130, 246, 0.18)', color: '#93C5FD' },
  LOW: { bg: 'rgba(148, 163, 184, 0.18)', color: '#CBD5E1' },
};

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendarPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { mode } = useThemeMode();
  const isDark = mode === 'dark';
  const chipStyles = isDark ? CHIP_STYLES_DARK : CHIP_STYLES_LIGHT;
  const outletCtx = useOutletContext<{ openCreateModal?: () => void } | null>();

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'calendar'],
    queryFn: () => taskApi.list({ page: 0, size: 100, sortBy: 'dueDate', sortDirection: 'ASC' }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ task, dueDate }: { task: Task; dueDate: string }) =>
      taskApi.update(task.id, {
        title: task.title,
        description: task.description ?? '',
        category: task.category ?? '',
        priority: task.priority,
        status: task.status,
        assignedToId: task.assignedTo?.id ?? null,
        dueDate,
      }),
    onMutate: async ({ task, dueDate }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks', 'calendar'] });
      const previous = queryClient.getQueryData<PagedResponse<Task>>(['tasks', 'calendar']);
      queryClient.setQueryData<PagedResponse<Task>>(['tasks', 'calendar'], (old) => {
        if (!old) return old;
        return {
          ...old,
          content: old.content.map((t) => (t.id === task.id ? { ...t, dueDate } : t)),
        };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast('Task due date updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(['tasks', 'calendar'], ctx.previous);
      }
      showToast(extractErrorMessage(err, 'Failed to reschedule task'), 'error');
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
    return <Alert severity="error">{extractErrorMessage(tasksQuery.error, 'Failed to load calendar tasks')}</Alert>;
  }

  const tasks = tasksQuery.data?.content ?? [];
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthLabel = currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  // Build Monday-first calendar cells (5 weeks = 35 days, or 7 days for week view)
  const firstOfMonth = new Date(year, month, 1);
  const startDayOffset = (firstOfMonth.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const gridStart = new Date(year, month, 1 - startDayOffset);

  const cells: Date[] = [];
  const totalCells = viewMode === 'week' ? 7 : 35;
  const baseDate = viewMode === 'week' ? new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - ((currentDate.getDay() + 6) % 7)) : gridStart;
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    cells.push(d);
  }

  const todayStr = new Date().toDateString();

  const tasksByDateKey = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!t.dueDate) continue;
    const key = t.dueDate.slice(0, 10);
    const list = tasksByDateKey.get(key) ?? [];
    list.push(t);
    tasksByDateKey.set(key, list);
  }

  const upcomingDeadlines = tasks
    .filter((t) => t.dueDate && t.status !== 'COMPLETED')
    .slice(0, 5);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h4">{monthLabel}</Typography>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
            }}
          >
            <IconButton
              size="small"
              onClick={() =>
                setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - (viewMode === 'month' ? 1 : 0), d.getDate() - (viewMode === 'week' ? 7 : 0)))
              }
            >
              <PrevIcon fontSize="small" />
            </IconButton>
            <Button size="small" color="inherit" onClick={() => setCurrentDate(new Date())}>
              Today
            </Button>
            <IconButton
              size="small"
              onClick={() =>
                setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + (viewMode === 'month' ? 1 : 0), d.getDate() + (viewMode === 'week' ? 7 : 0)))
              }
            >
              <NextIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <ToggleButtonGroup
            size="small"
            value={viewMode}
            exclusive
            onChange={(_, val) => val && setViewMode(val)}
            sx={{ bgcolor: 'background.paper' }}
          >
            <ToggleButton value="month" sx={{ textTransform: 'none', fontWeight: 600 }}>
              Month
            </ToggleButton>
            <ToggleButton value="week" sx={{ textTransform: 'none', fontWeight: 600 }}>
              Week
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => (outletCtx?.openCreateModal ? outletCtx.openCreateModal() : navigate('/tasks/new'))}
          >
            Add Task
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 9 }}>
          <Card sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                borderBottom: '1px solid',
                borderColor: 'divider',
                bgcolor: 'action.hover',
              }}
            >
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <Typography
                  key={day}
                  variant="caption"
                  fontWeight={600}
                  color="text.secondary"
                  textAlign="center"
                  sx={{ py: 1 }}
                >
                  {day}
                </Typography>
              ))}
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
              {cells.map((cellDate, idx) => {
                const dateKey = toLocalDateString(cellDate);
                const isToday = cellDate.toDateString() === todayStr;
                const isCurrentMonth = cellDate.getMonth() === month;
                const dayTasks = tasksByDateKey.get(dateKey) ?? [];
                const isDropTarget = dragOverDateKey === dateKey;

                const handleDropOnDay = (e: DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  setDragOverDateKey(null);
                  const taskId = e.dataTransfer.getData('text/plain') || draggingTaskId;
                  setDraggingTaskId(null);
                  if (!taskId) return;
                  const dragged = tasks.find((t) => t.id === taskId);
                  if (!dragged) return;
                  const currentDueKey = dragged.dueDate ? dragged.dueDate.slice(0, 10) : null;
                  if (currentDueKey === dateKey) return;
                  const isoDueDate = new Date(`${dateKey}T23:59:59Z`).toISOString();
                  rescheduleMutation.mutate({ task: dragged, dueDate: isoDueDate });
                };

                return (
                  <Box
                    key={dateKey}
                    data-testid={`calendar-day-${dateKey}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverDateKey !== dateKey) setDragOverDateKey(dateKey);
                    }}
                    onDragLeave={() => {
                      if (dragOverDateKey === dateKey) setDragOverDateKey(null);
                    }}
                    onDrop={handleDropOnDay}
                    sx={{
                      minWidth: 0,
                      minHeight: viewMode === 'week' ? 220 : 98,
                      p: 1,
                      borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid',
                      borderBottom: idx < totalCells - 7 ? '1px solid' : 'none',
                      borderColor: isDropTarget ? 'primary.main' : 'divider',
                      outline: isDropTarget ? '2px dashed' : 'none',
                      outlineColor: isDropTarget ? 'primary.main' : 'transparent',
                      outlineOffset: '-2px',
                      bgcolor: isDropTarget
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.16)'
                          : 'rgba(79, 70, 229, 0.08)'
                        : isToday
                          ? isDark
                            ? 'rgba(99, 102, 241, 0.09)'
                            : 'rgba(82, 70, 229, 0.05)'
                          : 'background.paper',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: isToday ? 'primary.main' : 'transparent',
                        color: isToday ? '#fff' : isCurrentMonth ? 'text.primary' : 'text.disabled',
                        fontSize: '0.78rem',
                        fontWeight: isToday ? 700 : 600,
                        mb: 0.5,
                      }}
                    >
                      {cellDate.getDate()}
                    </Box>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                      {dayTasks.slice(0, viewMode === 'week' ? 8 : 3).map((t) => {
                        const style = chipStyles[t.priority];
                        return (
                          <Box
                            key={t.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingTaskId(t.id);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', t.id);
                            }}
                            onDragEnd={() => {
                              setDraggingTaskId(null);
                              setDragOverDateKey(null);
                            }}
                            onClick={() => navigate(`/tasks/${t.id}`)}
                            sx={{
                              px: 0.75,
                              py: 0.25,
                              borderRadius: 1,
                              bgcolor: style.bg,
                              color: style.color,
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              cursor: 'grab',
                              userSelect: 'none',
                              opacity: draggingTaskId === t.id ? 0.5 : 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              '&:active': { cursor: 'grabbing' },
                              '&:hover': { opacity: 0.85 },
                            }}
                          >
                            {formatTaskCode(t.id)} {t.title}
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 3 }}>
          <Card>
            <CardContent sx={{ p: 2.25 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Upcoming Deadlines
              </Typography>
              {upcomingDeadlines.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No upcoming task deadlines.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1.5 }}>
                  {upcomingDeadlines.map((t) => (
                    <Box
                      key={t.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingTaskId(t.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', t.id);
                      }}
                      onDragEnd={() => {
                        setDraggingTaskId(null);
                        setDragOverDateKey(null);
                      }}
                      onClick={() => navigate(`/tasks/${t.id}`)}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        cursor: 'grab',
                        userSelect: 'none',
                        opacity: draggingTaskId === t.id ? 0.5 : 1,
                        '&:active': { cursor: 'grabbing' },
                        '&:hover': { borderColor: 'primary.main' },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          {formatDateOnly(t.dueDate)}
                        </Typography>
                        <PriorityBadge priority={t.priority} />
                      </Box>
                      <Typography variant="body2" fontWeight={700} sx={{ mb: 0.5 }}>
                        {t.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t.assignedTo ? t.assignedTo.fullName : 'Unassigned'}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
