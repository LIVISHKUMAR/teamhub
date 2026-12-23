import { z } from 'zod';

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200, 'Title cannot exceed 200 characters'),
  description: z.string().max(5000, 'Description cannot exceed 5000 characters').optional().or(z.literal('')),
  assignedToId: z.string().optional().or(z.literal('')),
  category: z.string().max(100, 'Category cannot exceed 100 characters').optional().or(z.literal('')),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED']),
  dueDate: z.string().optional().or(z.literal('')),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
