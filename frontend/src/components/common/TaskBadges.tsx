import { Box } from '@mui/material';
import type { Priority, TaskStatus } from '../../types';

const STATUS_STYLES: Record<TaskStatus, { label: string; bg: string; color: string; dot: string }> = {
  OPEN: { label: 'Open', bg: '#EFF6FF', color: '#2563EB', dot: '#2563EB' },
  IN_PROGRESS: { label: 'In Progress', bg: '#FFF7ED', color: '#C2410C', dot: '#EA580C' },
  COMPLETED: { label: 'Completed', bg: '#ECFDF5', color: '#15803D', dot: '#16A34A' },
};

const PRIORITY_STYLES: Record<Priority, { label: string; bg: string; color: string }> = {
  LOW: { label: 'Low', bg: '#F1F5F9', color: '#475569' },
  MEDIUM: { label: 'Medium', bg: '#EFF6FF', color: '#2563EB' },
  HIGH: { label: 'High', bg: '#FFF7ED', color: '#C2410C' },
  CRITICAL: { label: 'Critical', bg: '#FEF2F2', color: '#DC2626' },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_STYLES[status];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1.25,
        py: 0.4,
        borderRadius: '999px',
        bgcolor: cfg.bg,
        color: cfg.color,
        fontSize: '0.75rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cfg.dot }} />
      {cfg.label}
    </Box>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const cfg = PRIORITY_STYLES[priority];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: 1.25,
        py: 0.4,
        borderRadius: '999px',
        bgcolor: cfg.bg,
        color: cfg.color,
        fontSize: '0.75rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.label}
    </Box>
  );
}
