import type { Task } from '../types';

export function formatTaskCode(id: string): string {
  if (!id) return 'TH-000';
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 900;
  }
  return `TH-${100 + Math.abs(hash)}`;
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = ['#5246E5', '#2563EB', '#0D9488', '#D97706', '#7C3AED', '#DB2777'];

export function getAvatarColor(name: string | null | undefined): string {
  if (!name) return AVATAR_COLORS[0];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export function exportTasksToCsv(tasks: Task[]): void {
  const headers = ['Task ID', 'Title', 'Description', 'Category', 'Priority', 'Status', 'Assigned To', 'Due Date', 'Created At'];
  const escape = (val: string | null | undefined) => {
    const str = (val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const rows = tasks.map((t) => [
    formatTaskCode(t.id),
    escape(t.title),
    escape(t.description),
    escape(t.category),
    t.priority,
    t.status,
    escape(t.assignedTo?.fullName ?? 'Unassigned'),
    t.dueDate ?? '',
    t.createdAt,
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `teamhub-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
