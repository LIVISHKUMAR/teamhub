import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { TaskForm } from '../components/tasks/TaskForm';
import type { TaskFormValues } from '../schemas/taskSchemas';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';
import { toDateInputValue } from '../utils/dateUtils';

export function EditTaskPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const taskQuery = useQuery({
    queryKey: ['task', id],
    queryFn: () => taskApi.getById(id!),
    enabled: !!id,
  });

  const mutation = useMutation({
    mutationFn: (payload: Parameters<typeof taskApi.update>[1]) => taskApi.update(id!, payload),
    onSuccess: () => {
      showToast('Task updated successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/tasks/${id}`);
    },
    onError: (err) => {
      setErrorMsg(extractErrorMessage(err, 'Failed to update task'));
    },
  });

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

  const handleSubmit = async (values: TaskFormValues) => {
    setErrorMsg(null);
    await mutation.mutateAsync({
      title: values.title,
      description: values.description || undefined,
      assignedToId: values.assignedToId || null,
      category: values.category || undefined,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate ? new Date(`${values.dueDate}T23:59:59Z`).toISOString() : null,
    });
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Edit Task
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Update task details, status, priority, or assignment
      </Typography>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMsg}
        </Alert>
      )}

      <TaskForm
        defaultValues={{
          title: task.title,
          description: task.description ?? '',
          assignedToId: task.assignedTo?.id ?? '',
          category: task.category ?? '',
          priority: task.priority,
          status: task.status,
          dueDate: toDateInputValue(task.dueDate),
        }}
        submitLabel="Save Changes"
        isSubmitting={mutation.isPending}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/tasks/${task.id}`)}
      />
    </Box>
  );
}
