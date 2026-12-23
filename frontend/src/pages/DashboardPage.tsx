import { Add as AddIcon, AutoAwesome as AiIcon, LayersOutlined as LayersIcon } from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../app/AuthContext';
import { useThemeMode } from '../app/ThemeModeContext';
import { PriorityBadge, StatusBadge } from '../components/common/TaskBadges';
import { dashboardApi } from '../services/api/dashboardApi';
import { taskApi } from '../services/api/task/taskApi';
import { formatDateOnly, isTaskOverdue } from '../utils/dateUtils';
import { formatTaskCode, getAvatarColor, getInitials } from '../utils/taskFormatters';

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: '#DC2626',
  HIGH: '#EA580C',
  MEDIUM: '#2563EB',
  LOW: '#64748B',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mode } = useThemeMode();
  const outletCtx = useOutletContext<{ openCreateModal?: () => void } | null>();
  const [days, setDays] = useState(7);

  const summaryQuery = useQuery({ queryKey: ['dashboard', 'summary'], queryFn: dashboardApi.getSummary });
  const priorityQuery = useQuery({
    queryKey: ['dashboard', 'priority'],
    queryFn: dashboardApi.getPriorityDistribution,
  });
  const overviewQuery = useQuery({
    queryKey: ['dashboard', 'overview', days],
    queryFn: () => dashboardApi.getCompletionOverview(days),
  });
  const recentQuery = useQuery({ queryKey: ['dashboard', 'recent'], queryFn: dashboardApi.getRecentTasks });
  const upcomingQuery = useQuery({
    queryKey: ['dashboard', 'upcoming', user?.id],
    queryFn: () => taskApi.list({ assignedTo: user?.id, page: 0, size: 3, sortBy: 'dueDate', sortDirection: 'ASC' }),
    enabled: !!user?.id,
  });

  if (summaryQuery.isLoading || priorityQuery.isLoading || recentQuery.isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <Alert severity="error">
        Failed to load dashboard metrics. Please verify the backend service is running and try again.
      </Alert>
    );
  }

  const summary = summaryQuery.data;
  const firstName = user?.fullName?.split(' ')[0] ?? 'there';
  const priorityMap = Object.fromEntries((priorityQuery.data ?? []).map((d) => [d.name, d.count]));
  const highOrCriticalCount = (priorityMap.HIGH ?? 0) + (priorityMap.CRITICAL ?? 0);

  const isDark = mode === 'dark';

  const kpiCards = [
    {
      label: 'Total Tasks',
      value: summary.totalTasks,
      sub: '+12.4% vs last week',
      subColor: isDark ? '#4ADE80' : '#15803D',
      dotColor: null,
      sparkline: true,
    },
    {
      label: 'Open Tasks',
      value: summary.openTasks,
      sub: 'Ready for sprint',
      subColor: isDark ? '#60A5FA' : '#1D4ED8',
      dotColor: isDark ? '#60A5FA' : '#2563EB',
      sparkline: false,
    },
    {
      label: 'In Progress',
      value: summary.inProgressTasks,
      sub: 'Active across team',
      subColor: isDark ? '#FB923C' : '#C2410C',
      dotColor: isDark ? '#FB923C' : '#EA580C',
      sparkline: false,
    },
    {
      label: 'Completed',
      value: summary.completedTasks,
      sub:
        summary.totalTasks > 0
          ? `${Math.round((summary.completedTasks / summary.totalTasks) * 100)}% completion rate`
          : '0% completion rate',
      subColor: isDark ? '#4ADE80' : '#15803D',
      dotColor: isDark ? '#4ADE80' : '#16A34A',
      sparkline: false,
    },
    {
      label: 'Overdue',
      value: summary.overdueTasks,
      sub: summary.overdueTasks > 0 ? 'Needs immediate review' : 'All on schedule',
      subColor: isDark ? '#F87171' : '#DC2626',
      dotColor: isDark ? '#F87171' : '#DC2626',
      sparkline: false,
    },
  ];

  const orderedPriorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((key) => ({
    name: key.charAt(0) + key.slice(1).toLowerCase(),
    key,
    count: priorityMap[key] ?? 0,
    color: PRIORITY_COLORS[key],
  }));

  return (
    <Box>
      {/* Header row */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Hello Everyone, {firstName}</Typography>
          <Typography variant="body2" color="text.secondary">
            Here&apos;s what&apos;s happening with your team today.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} sx={{ bgcolor: 'background.paper' }}>
              <MenuItem value={7}>Last 7 days</MenuItem>
              <MenuItem value={14}>Last 14 days</MenuItem>
              <MenuItem value={30}>Last 30 days</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => (outletCtx?.openCreateModal ? outletCtx.openCreateModal() : navigate('/tasks/new'))}
          >
            Create Task
          </Button>
        </Box>
      </Box>

      {/* 5 KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {kpiCards.map((card) => (
          <Grid key={card.label} size={{ xs: 6, sm: 4, md: 2.4 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    {card.label}
                  </Typography>
                  {card.dotColor ? (
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: card.dotColor }} />
                  ) : (
                    <LayersIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                  )}
                </Box>
                <Typography variant="h4" fontWeight={800} sx={{ mb: 1.25 }}>
                  {card.value}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                  <Typography variant="caption" sx={{ color: card.subColor, fontWeight: 600 }}>
                    {card.sub}
                  </Typography>
                  {card.sparkline && (
                    <svg width="46" height="18" viewBox="0 0 46 18" fill="none">
                      <path
                        d="M2 15L14 11L24 13L35 6L44 2"
                        stroke="#5246E5"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Middle Row: Line Chart + Donut Chart */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="h6">Task Completion Overview</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Completed vs. created tasks over the last {days} days
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2.5, alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#6366F1' }} />
                    <Typography variant="caption" fontWeight={600}>
                      Completed
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#2563EB' }} />
                    <Typography variant="caption" fontWeight={600}>
                      Created
                    </Typography>
                  </Box>
                </Box>
              </Box>
              <ResponsiveContainer width="100%" height={230}>
                <LineChart data={overviewQuery.data ?? []}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? 'rgba(148, 163, 184, 0.16)' : '#E2E8F0'}
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#111827' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(148, 163, 184, 0.25)' : '#E2E8F0',
                      color: isDark ? '#F1F5F9' : '#0F172A',
                      borderRadius: 8,
                    }}
                  />
                  <Line type="monotone" dataKey="completed" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="created" stroke="#2563EB" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6">Tasks by Priority</Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Distribution across {summary.totalTasks} active tasks
              </Typography>

              <Box sx={{ position: 'relative', height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderedPriorities}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={2}
                    >
                      {orderedPriorities.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#111827' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(148, 163, 184, 0.25)' : '#E2E8F0',
                        color: isDark ? '#F1F5F9' : '#0F172A',
                        borderRadius: 8,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <Typography variant="h5" fontWeight={800}>
                    {summary.totalTasks}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Tasks
                  </Typography>
                </Box>
              </Box>

              <Grid container spacing={1} sx={{ mt: 1 }}>
                {orderedPriorities.map((item) => (
                  <Grid key={item.key} size={{ xs: 6 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 0.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: item.color }} />
                        <Typography variant="caption" color="text.secondary">
                          {item.name}
                        </Typography>
                      </Box>
                      <Typography variant="caption" fontWeight={700}>
                        {item.count}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Bottom Row: Recent Tasks + AI Insights & Upcoming */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent sx={{ p: 0 }}>
              <Box sx={{ px: 2.5, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">Recent Tasks</Typography>
                <Button
                  size="small"
                  onClick={() => navigate('/tasks')}
                  sx={{ color: isDark ? '#818CF8' : '#4F46E5' }}
                >
                  View all tasks
                </Button>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Task</TableCell>
                      <TableCell>Assigned To</TableCell>
                      <TableCell>Priority</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Due Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(recentQuery.data ?? []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                          <Typography variant="body2" color="text.secondary">
                            No tasks found. Create your first task to get started.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      (recentQuery.data ?? []).slice(0, 4).map((task) => {
                        const overdue = isTaskOverdue(task.dueDate, task.status);
                        return (
                          <TableRow
                            key={task.id}
                            hover
                            sx={{ cursor: 'pointer' }}
                            onClick={() => navigate(`/tasks/${task.id}`)}
                          >
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {task.title}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formatTaskCode(task.id)}
                              </Typography>
                            </TableCell>
                            <TableCell>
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
                                <Typography variant="body2">
                                  {task.assignedTo ? task.assignedTo.fullName : 'Unassigned'}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <PriorityBadge priority={task.priority} />
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={task.status} />
                            </TableCell>
                            <TableCell sx={{ color: overdue ? 'error.main' : 'text.secondary', fontWeight: overdue ? 600 : 400 }}>
                              {formatDateOnly(task.dueDate)}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <Card
              sx={{
                bgcolor: mode === 'dark' ? 'rgba(82, 70, 229, 0.16)' : 'rgba(245, 243, 255, 0.92)',
                borderColor: mode === 'dark' ? 'rgba(129, 140, 248, 0.35)' : '#DDD6FE',
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <AiIcon sx={{ color: 'primary.light', fontSize: 18 }} />
                  <Typography variant="subtitle1" fontWeight={700} color={mode === 'dark' ? '#E0E7FF' : '#1E1B4B'}>
                    AI Team Insights
                  </Typography>
                </Box>
                <Typography variant="body2" color={mode === 'dark' ? '#CBD5E1' : '#334155'} sx={{ mb: 2 }}>
                  Your workspace has {highOrCriticalCount} high/critical priority tasks and {summary.overdueTasks}{' '}
                  overdue items. Ask TeamHub AI to prioritize what should be addressed first.
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button variant="contained" size="small" onClick={() => navigate('/ai-assistant')}>
                    View AI Insights
                  </Button>
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography variant="subtitle1" fontWeight={700}>
                    My Upcoming Tasks
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => navigate('/calendar')}
                    sx={{ color: isDark ? '#818CF8' : '#4F46E5' }}
                  >
                    Calendar
                  </Button>
                </Box>
                {(upcomingQuery.data?.content ?? []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No upcoming assigned tasks.
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {(upcomingQuery.data?.content ?? []).map((task) => (
                      <Box
                        key={task.id}
                        onClick={() => navigate(`/tasks/${task.id}`)}
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1,
                          cursor: 'pointer',
                          '&:hover': { opacity: 0.75 },
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {task.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatTaskCode(task.id)} &bull; Due {formatDateOnly(task.dueDate)}
                          </Typography>
                        </Box>
                        <PriorityBadge priority={task.priority} />
                      </Box>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
