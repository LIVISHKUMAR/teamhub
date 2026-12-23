import {
  Add as AddIcon,
  Download as ExportIcon,
  MoreHoriz as MoreIcon,
  Search as SearchIcon,
  TableRowsOutlined as TableIcon,
  ViewKanbanOutlined as BoardIcon,
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Checkbox,
  CircularProgress,
  FormControl,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { useToast } from '../app/ToastContext';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '../components/common/TaskBadges';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';
import { userApi } from '../services/api/userApi';
import type { Priority, Task, TaskFilterParams, TaskStatus } from '../types';
import { formatDateOnly, isTaskOverdue } from '../utils/dateUtils';
import { exportTasksToCsv, formatTaskCode, getAvatarColor, getInitials } from '../utils/taskFormatters';

interface TaskListPageProps {
  myTasksOnly?: boolean;
}

export function TaskListPage({ myTasksOnly = false }: TaskListPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const outletCtx = useOutletContext<{ openCreateModal?: () => void } | null>();

  const [filters, setFilters] = useState<TaskFilterParams>({
    keyword: searchParams.get('keyword') ?? '',
    status: '',
    priority: '',
    assignedTo: myTasksOnly ? user?.id ?? '' : '',
    page: 0,
    size: 10,
    sortBy: 'dueDate',
    sortDirection: 'ASC',
  });

  useEffect(() => {
    const kw = searchParams.get('keyword');
    if (kw !== null) {
      setFilters((prev) => ({ ...prev, keyword: kw, page: 0 }));
    }
  }, [searchParams]);

  useEffect(() => {
    if (myTasksOnly && user?.id) {
      setFilters((prev) => ({ ...prev, assignedTo: user.id, page: 0 }));
    }
  }, [myTasksOnly, user?.id]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [menuAnchor, setMenuAnchor] = useState<{ el: HTMLElement; task: Task } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => taskApi.list(filters),
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: userApi.listAssignable,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => taskApi.delete(id),
    onSuccess: () => {
      showToast('Task deleted successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['sidebar-counts'] });
      setDeleteTarget(null);
    },
    onError: (err) => {
      showToast(extractErrorMessage(err, 'Failed to delete task'), 'error');
      setDeleteTarget(null);
    },
  });

  const handleClearFilters = () => {
    setFilters({
      keyword: '',
      status: '',
      priority: '',
      assignedTo: myTasksOnly ? user?.id ?? '' : '',
      page: 0,
      size: filters.size ?? 10,
      sortBy: 'dueDate',
      sortDirection: 'ASC',
    });
  };

  const rows = tasksQuery.data?.content ?? [];
  const totalElements = tasksQuery.data?.totalElements ?? 0;
  const page = tasksQuery.data?.page ?? 0;
  const size = tasksQuery.data?.size ?? 10;
  const totalPages = Math.max(1, tasksQuery.data?.totalPages ?? 1);
  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min(totalElements, (page + 1) * size);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">{myTasksOnly ? 'My Tasks' : 'All Tasks'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {myTasksOnly
              ? 'Tasks assigned directly to you.'
              : "Manage and track all your team's work in one place."}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <ToggleButtonGroup
            size="small"
            value="table"
            exclusive
            onChange={(_, val) => {
              if (val === 'board') navigate('/board');
            }}
            sx={{ bgcolor: 'background.paper' }}
          >
            <ToggleButton value="table" sx={{ px: 1.5, gap: 0.75, textTransform: 'none', fontWeight: 600 }}>
              <TableIcon fontSize="small" />
              Table
            </ToggleButton>
            <ToggleButton value="board" sx={{ px: 1.5, gap: 0.75, textTransform: 'none', fontWeight: 600 }}>
              <BoardIcon fontSize="small" />
              Board
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="outlined"
            color="inherit"
            startIcon={<ExportIcon fontSize="small" />}
            onClick={() => {
              exportTasksToCsv(rows);
              showToast(`Exported ${rows.length} tasks to CSV`, 'success');
            }}
            sx={{ bgcolor: 'background.paper', borderColor: 'divider' }}
          >
            Export
          </Button>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => (outletCtx?.openCreateModal ? outletCtx.openCreateModal() : navigate('/tasks/new'))}
          >
            Create Task
          </Button>
        </Box>
      </Box>

      {/* Filter bar */}
      <Card sx={{ mb: 2.5, p: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search by ID, title, or description..."
            value={filters.keyword ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value, page: 0 }))}
            sx={{ minWidth: 230, flexGrow: 1 }}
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

          <FormControl size="small" sx={{ minWidth: 135 }}>
            <Select
              displayEmpty
              value={filters.status ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, status: e.target.value as TaskStatus | '', page: 0 }))
              }
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="OPEN">Open</MenuItem>
              <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 135 }}>
            <Select
              displayEmpty
              value={filters.priority ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, priority: e.target.value as Priority | '', page: 0 }))
              }
            >
              <MenuItem value="">All Priorities</MenuItem>
              <MenuItem value="LOW">Low</MenuItem>
              <MenuItem value="MEDIUM">Medium</MenuItem>
              <MenuItem value="HIGH">High</MenuItem>
              <MenuItem value="CRITICAL">Critical</MenuItem>
            </Select>
          </FormControl>

          {!myTasksOnly && (
            <FormControl size="small" sx={{ minWidth: 145 }}>
              <Select
                displayEmpty
                value={filters.assignedTo ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, assignedTo: e.target.value, page: 0 }))}
              >
                <MenuItem value="">All Assignees</MenuItem>
                {(usersQuery.data ?? []).map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.fullName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl size="small" sx={{ minWidth: 155 }}>
            <Select
              value={filters.sortBy ?? 'dueDate'}
              onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value, page: 0 }))}
            >
              <MenuItem value="dueDate">Sort: Due Date</MenuItem>
              <MenuItem value="createdAt">Sort: Created Date</MenuItem>
            </Select>
          </FormControl>

          <Button size="small" onClick={handleClearFilters} sx={{ color: 'primary.main' }}>
            Clear filters
          </Button>
        </Box>
      </Card>

      {/* Table Card */}
      <Card>
        {tasksQuery.isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : tasksQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{extractErrorMessage(tasksQuery.error, 'Failed to load tasks')}</Alert>
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              No tasks match your filters
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Try adjusting your search criteria or create a new task.
            </Typography>
            <Button variant="outlined" onClick={handleClearFilters}>
              Reset Filters
            </Button>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={rows.length > 0 && selectedIds.length === rows.length}
                        onChange={(e) => setSelectedIds(e.target.checked ? rows.map((r) => r.id) : [])}
                      />
                    </TableCell>
                    <TableCell>Task ID</TableCell>
                    <TableCell>Task Title &amp; Description</TableCell>
                    <TableCell>Assigned To</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Due Date</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((task) => {
                    const overdue = isTaskOverdue(task.dueDate, task.status);
                    return (
                      <TableRow key={task.id} hover>
                        <TableCell padding="checkbox">
                          <Checkbox
                            size="small"
                            checked={selectedIds.includes(task.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, task.id] : prev.filter((id) => id !== task.id)
                              )
                            }
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {formatTaskCode(task.id)}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 320 }}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            sx={{ cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
                            onClick={() => navigate(`/tasks/${task.id}`)}
                          >
                            {task.title}
                          </Typography>
                          {task.description && (
                            <Typography variant="caption" color="text.secondary" noWrap display="block">
                              {task.description}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar
                              sx={{
                                width: 26,
                                height: 26,
                                fontSize: '0.7rem',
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
                        <TableCell sx={{ color: overdue ? 'error.main' : 'text.secondary', fontWeight: overdue ? 600 : 400, whiteSpace: 'nowrap' }}>
                          {formatDateOnly(task.dueDate)}
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {formatDateOnly(task.createdAt)}
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={(e) => setMenuAnchor({ el: e.currentTarget, task })}
                            aria-label="task actions"
                          >
                            <MoreIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Pagination Footer matching reference */}
            <Box
              sx={{
                px: 2.5,
                py: 1.75,
                borderTop: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="caption" color="text.secondary">
                  Showing <strong>{startItem}–{endItem}</strong> of <strong>{totalElements}</strong> tasks
                </Typography>
                <Select
                  size="small"
                  value={size}
                  onChange={(e) => setFilters((prev) => ({ ...prev, size: Number(e.target.value), page: 0 }))}
                  sx={{ fontSize: '0.75rem', height: 30 }}
                >
                  <MenuItem value={5}>5 / page</MenuItem>
                  <MenuItem value={10}>10 / page</MenuItem>
                  <MenuItem value={25}>25 / page</MenuItem>
                </Select>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  disabled={page === 0}
                  onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(0, page - 1) }))}
                  sx={{ minWidth: 54, borderColor: 'divider' }}
                >
                  Prev
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, idx) => (
                  <Button
                    key={idx}
                    size="small"
                    variant={idx === page ? 'contained' : 'outlined'}
                    color={idx === page ? 'primary' : 'inherit'}
                    onClick={() => setFilters((prev) => ({ ...prev, page: idx }))}
                    sx={{ minWidth: 32, borderColor: 'divider' }}
                  >
                    {idx + 1}
                  </Button>
                ))}
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}
                  sx={{ minWidth: 54, borderColor: 'divider' }}
                >
                  Next
                </Button>
              </Box>
            </Box>
          </>
        )}
      </Card>

      <Menu anchorEl={menuAnchor?.el} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem
          onClick={() => {
            if (menuAnchor) navigate(`/tasks/${menuAnchor.task.id}`);
            setMenuAnchor(null);
          }}
        >
          View Details
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuAnchor) navigate(`/tasks/${menuAnchor.task.id}/edit`);
            setMenuAnchor(null);
          }}
        >
          Edit Task
        </MenuItem>
        <MenuItem
          sx={{ color: 'error.main' }}
          onClick={() => {
            if (menuAnchor) setDeleteTarget(menuAnchor.task);
            setMenuAnchor(null);
          }}
        >
          Delete Task
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
