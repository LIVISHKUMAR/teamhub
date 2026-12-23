import { zodResolver } from '@hookform/resolvers/zod';
import { AutoAwesome as AiIcon, Close as CloseIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  Divider,
  FormControl,
  FormHelperText,
  Grid2 as Grid,
  IconButton,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../app/ToastContext';
import { taskFormSchema, type TaskFormValues } from '../../schemas/taskSchemas';
import { aiApi } from '../../services/api/ai/aiApi';
import { extractErrorMessage } from '../../services/api/axiosClient';
import { taskApi } from '../../services/api/task/taskApi';
import { userApi } from '../../services/api/userApi';
import type { TaskSuggestionResponse } from '../../types';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateTaskModal({ open, onClose }: CreateTaskModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<TaskSuggestionResponse | null>(null);

  const usersQuery = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: userApi.listAssignable,
    enabled: open,
  });

  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      assignedToId: '',
      category: '',
      priority: 'MEDIUM',
      status: 'OPEN',
      dueDate: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: taskApi.create,
    onSuccess: (created) => {
      showToast('Task created successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['sidebar-counts'] });
      reset();
      setSuggestion(null);
      setAiError(null);
      setSubmitError(null);
      onClose();
      navigate(`/tasks/${created.id}`);
    },
    onError: (err) => {
      setSubmitError(extractErrorMessage(err, 'Failed to create task'));
    },
  });

  const handleGenerateSuggestions = async () => {
    const title = getValues('title').trim();
    const description = (getValues('description') ?? '').trim();
    if (!title) {
      showToast('Please enter a task title first.', 'warning');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await aiApi.suggestTask({ title, description });
      if (!res.aiAvailable) {
        setAiError(res.message || 'AI assistant is currently unavailable.');
        setSuggestion(null);
      } else {
        setSuggestion(res);
      }
    } catch (err) {
      setAiError(extractErrorMessage(err, 'AI service is unavailable.'));
      setSuggestion(null);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAccept = () => {
    if (!suggestion) return;
    if (suggestion.category) {
      setValue('category', suggestion.category, { shouldValidate: true });
    }
    if (suggestion.priority) {
      setValue('priority', suggestion.priority, { shouldValidate: true });
    }
    showToast('AI suggestions applied. Review and click Create Task to save.', 'success');
    setSuggestion(null);
  };

  const handleReject = () => {
    setSuggestion(null);
    showToast('AI suggestions dismissed.', 'info');
  };

  const onSubmit = async (values: TaskFormValues) => {
    setSubmitError(null);
    await createMutation.mutateAsync({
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
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, maxWidth: 620 } }}
    >
      <Box sx={{ px: 3, pt: 2.5, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Create New Task
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Add task details or generate AI-assisted priority and effort estimates.
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} aria-label="close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Divider />

      <DialogContent sx={{ p: 3 }}>
        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {submitError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
            Task Title <Box component="span" color="error.main">*</Box>
          </Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="Optimize dashboard query latency"
            {...register('title')}
            error={!!errors.title}
            helperText={errors.title?.message}
            sx={{ mb: 2 }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={600}>
              Description
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={aiLoading ? <CircularProgress size={14} /> : <AiIcon fontSize="small" />}
              onClick={handleGenerateSuggestions}
              disabled={aiLoading}
              sx={{
                bgcolor: '#F5F3FF',
                borderColor: '#DDD6FE',
                color: '#5246E5',
                fontSize: '0.75rem',
                py: 0.35,
                '&:hover': { bgcolor: '#EDE9FE', borderColor: '#C4B5FD' },
              }}
            >
              {aiLoading ? 'Generating...' : 'Generate AI Suggestions'}
            </Button>
          </Box>
          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            placeholder="Describe what needs to be done..."
            {...register('description')}
            error={!!errors.description}
            helperText={errors.description?.message}
            sx={{ mb: 2 }}
          />

          {aiError && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {aiError}
            </Alert>
          )}

          {suggestion && (
            <Box
              sx={{
                p: 2,
                mb: 2.5,
                borderRadius: 2.5,
                bgcolor: '#F5F3FF',
                border: '1px solid #DDD6FE',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <AiIcon sx={{ color: '#5246E5', fontSize: 18 }} />
                  <Typography variant="subtitle2" fontWeight={700} color="#1E1B4B">
                    AI Task Suggestions
                  </Typography>
                </Box>
                <Chip
                  label="Ready to review"
                  size="small"
                  sx={{ bgcolor: '#EDE9FE', color: '#5246E5', fontWeight: 600, fontSize: '0.7rem' }}
                />
              </Box>

              <Grid container spacing={1.25} sx={{ mb: 1.5 }}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Box sx={{ p: 1.25, bgcolor: '#FFFFFF', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Category
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {suggestion.category || 'General'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Box sx={{ p: 1.25, bgcolor: '#FFFFFF', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Suggested Priority
                    </Typography>
                    <Typography variant="body2" fontWeight={600} color="#C2410C">
                      {suggestion.priority}
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Box sx={{ p: 1.25, bgcolor: '#FFFFFF', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Complexity
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {suggestion.complexity}
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Box sx={{ p: 1.25, bgcolor: '#FFFFFF', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Suggested Effort
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {suggestion.estimatedEffort || '2-3 days'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                <strong>Reason:</strong> &ldquo;{suggestion.reasoning}&rdquo;
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                <Button size="small" variant="outlined" color="inherit" onClick={handleReject} sx={{ bgcolor: '#FFFFFF' }}>
                  Reject Suggestions
                </Button>
                <Button size="small" variant="contained" onClick={handleAccept}>
                  Accept Suggestions
                </Button>
              </Box>
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                Assigned To
              </Typography>
              <Controller
                name="assignedToId"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth size="small">
                    <Select {...field} displayEmpty>
                      <MenuItem value="">Unassigned</MenuItem>
                      {(usersQuery.data ?? []).map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.fullName}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                Priority
              </Typography>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth size="small" error={!!errors.priority}>
                    <Select {...field}>
                      <MenuItem value="LOW">Low</MenuItem>
                      <MenuItem value="MEDIUM">Medium</MenuItem>
                      <MenuItem value="HIGH">High</MenuItem>
                      <MenuItem value="CRITICAL">Critical</MenuItem>
                    </Select>
                    {errors.priority && <FormHelperText>{errors.priority.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                Status
              </Typography>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth size="small">
                    <Select {...field}>
                      <MenuItem value="OPEN">Open</MenuItem>
                      <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                      <MenuItem value="COMPLETED">Completed</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                Due Date
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="date"
                slotProps={{ inputLabel: { shrink: true } }}
                {...register('dueDate')}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2.5 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography variant="caption" color="text.secondary">
              AI suggestions never auto-save. Review before creating.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" color="inherit" onClick={onClose} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Task'}
              </Button>
            </Box>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
