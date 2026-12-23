import { Alert, Box, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { TaskForm } from '../components/tasks/TaskForm';
import type { TaskFormValues } from '../schemas/taskSchemas';
import { extractErrorMessage } from '../services/api/axiosClient';
import { taskApi } from '../services/api/task/taskApi';

export function CreateTaskPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: taskApi.create,
    onSuccess: (created) => {
      showToast('Task created successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/tasks/${created.id}`);
    },
    onError: (err) => {
      setErrorMsg(extractErrorMessage(err, 'Failed to create task'));
    },
  });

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
        Create Task
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Fill in task details or use the AI assistant to suggest classification and priority
      </Typography>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMsg}
        </Alert>
      )}

      <TaskForm
        submitLabel="Create Task"
        isSubmitting={mutation.isPending}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/tasks')}
      />
    </Box>
  );
}
