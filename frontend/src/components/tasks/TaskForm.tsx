import { zodResolver } from '@hookform/resolvers/zod';
import {
  AutoAwesome as AiIcon,
  Check as AcceptIcon,
  Close as RejectIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormHelperText,
  Grid2 as Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useToast } from '../../app/ToastContext';
import { taskFormSchema, type TaskFormValues } from '../../schemas/taskSchemas';
import { aiApi } from '../../services/api/ai/aiApi';
import { extractErrorMessage } from '../../services/api/axiosClient';
import { userApi } from '../../services/api/userApi';
import type { TaskSuggestionResponse } from '../../types';

interface TaskFormProps {
  defaultValues?: Partial<TaskFormValues>;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  defaultValues,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const { showToast } = useToast();
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<TaskSuggestionResponse | null>(null);

  const usersQuery = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: userApi.listAssignable,
  });

  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: defaultValues?.title ?? '',
      description: defaultValues?.description ?? '',
      assignedToId: defaultValues?.assignedToId ?? '',
      category: defaultValues?.category ?? '',
      priority: defaultValues?.priority ?? 'MEDIUM',
      status: defaultValues?.status ?? 'OPEN',
      dueDate: defaultValues?.dueDate ?? '',
    },
  });

  const handleGenerateSuggestions = async () => {
    const title = getValues('title').trim();
    const description = (getValues('description') ?? '').trim();
    if (!title) {
      showToast('Please enter a task title before generating AI suggestions.', 'warning');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiApi.suggestTask({ title, description });
      if (!result.aiAvailable) {
        setAiError(result.message || 'AI assistant is currently unavailable.');
        setSuggestion(null);
      } else {
        setSuggestion(result);
      }
    } catch (err) {
      setAiError(extractErrorMessage(err, 'AI service is unavailable. Please try again later.'));
      setSuggestion(null);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (!suggestion) return;
    if (suggestion.category) {
      setValue('category', suggestion.category, { shouldValidate: true, shouldDirty: true });
    }
    if (suggestion.priority) {
      setValue('priority', suggestion.priority, { shouldValidate: true, shouldDirty: true });
    }
    showToast('AI suggestions applied to form fields. Review and save when ready.', 'success');
    setSuggestion(null);
  };

  const handleRejectSuggestion = () => {
    setSuggestion(null);
    showToast('AI suggestions dismissed. Form values unchanged.', 'info');
  };

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <TextField
                label="Title"
                fullWidth
                required
                margin="normal"
                {...register('title')}
                error={!!errors.title}
                helperText={errors.title?.message}
              />

              <TextField
                label="Description"
                fullWidth
                multiline
                rows={4}
                margin="normal"
                {...register('description')}
                error={!!errors.description}
                helperText={errors.description?.message}
              />

              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Category"
                    fullWidth
                    placeholder="e.g., Performance, Security, Feature"
                    {...register('category')}
                    error={!!errors.category}
                    helperText={errors.category?.message}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="assignedToId"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Assign To</InputLabel>
                        <Select {...field} label="Assign To">
                          <MenuItem value="">Unassigned</MenuItem>
                          {(usersQuery.data ?? []).map((u) => (
                            <MenuItem key={u.id} value={u.id}>
                              {u.fullName} ({u.email})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.priority}>
                        <InputLabel>Priority</InputLabel>
                        <Select {...field} label="Priority">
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

                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.status}>
                        <InputLabel>Status</InputLabel>
                        <Select {...field} label="Status">
                          <MenuItem value="OPEN">Open</MenuItem>
                          <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                          <MenuItem value="COMPLETED">Completed</MenuItem>
                        </Select>
                        {errors.status && <FormHelperText>{errors.status.message}</FormHelperText>}
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Due Date"
                    type="date"
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                    {...register('dueDate')}
                    error={!!errors.dueDate}
                    helperText={errors.dueDate?.message}
                  />
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
                <Button variant="outlined" onClick={onCancel} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" variant="contained" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : submitLabel}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <AiIcon color="primary" />
                <Typography variant="h6">AI Task Assistant</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Analyze your task title and description to get category, priority, complexity, effort, and due-date suggestions.
              </Typography>

              <Button
                variant="outlined"
                fullWidth
                startIcon={aiLoading ? <CircularProgress size={18} /> : <AiIcon />}
                onClick={handleGenerateSuggestions}
                disabled={aiLoading}
              >
                {aiLoading ? 'Generating Suggestions...' : 'Generate AI Suggestions'}
              </Button>

              {aiError && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  {aiError}
                </Alert>
              )}

              {suggestion && (
                <Box sx={{ mt: 2.5 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" gutterBottom>
                    Suggested Classification
                  </Typography>

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Category:
                      </Typography>
                      <Chip label={suggestion.category || 'General'} size="small" />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Priority:
                      </Typography>
                      <Chip label={suggestion.priority || 'MEDIUM'} size="small" color="primary" />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Complexity:
                      </Typography>
                      <Chip label={suggestion.complexity || 'MEDIUM'} size="small" variant="outlined" />
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Estimated Effort:
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        {suggestion.estimatedEffort || '—'}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Suggested Due-Date Range:
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        {suggestion.suggestedDueDateRange || '—'}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Reasoning:
                      </Typography>
                      <Typography variant="body2">{suggestion.reasoning || '—'}</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      fullWidth
                      startIcon={<AcceptIcon />}
                      onClick={handleAcceptSuggestion}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      size="small"
                      fullWidth
                      startIcon={<RejectIcon />}
                      onClick={handleRejectSuggestion}
                    >
                      Reject
                    </Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
