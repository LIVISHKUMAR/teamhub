import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIAssistantPage } from '../pages/AIAssistantPage';
import { aiApi } from '../services/api/ai/aiApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/ai/aiApi', () => ({
  aiApi: {
    searchTasks: vi.fn(),
  },
}));

describe('AIAssistantPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('performs natural language search and displays interpreted filters and tasks', async () => {
    const user = userEvent.setup();
    vi.mocked(aiApi.searchTasks).mockResolvedValue({
      aiAvailable: true,
      query: 'Show me all high-priority tasks',
      interpretation: {
        keyword: null,
        status: null,
        priority: 'HIGH',
        assignedUser: null,
        overdueOnly: false,
        sortBy: 'dueDate',
        sortDirection: 'ASC',
      },
      tasks: [
        {
          id: 't-1',
          title: 'Optimize SQL Queries',
          description: 'Fix slow query',
          assignedTo: null,
          createdBy: { id: 'u1', fullName: 'Admin', email: 'admin@teamhub.local' },
          category: 'Performance',
          priority: 'HIGH',
          status: 'OPEN',
          dueDate: null,
          createdAt: '2026-12-11T10:00:00Z',
          updatedAt: '2026-12-11T10:00:00Z',
        },
      ],
      explanation: 'Showing tasks with HIGH priority.',
    });

    renderWithProviders(<AIAssistantPage />, '/ai-assistant');

    await user.type(screen.getByLabelText(/ask about your tasks/i), 'Show me all high-priority tasks');
    await user.click(screen.getByRole('button', { name: /ask ai/i }));

    await waitFor(() => {
      expect(screen.getByText('Optimize SQL Queries')).toBeInTheDocument();
      expect(screen.getByText('Priority: HIGH')).toBeInTheDocument();
      expect(screen.getByText('Showing tasks with HIGH priority.')).toBeInTheDocument();
    });
  });

  it('shows error alert when natural language search fails', async () => {
    const user = userEvent.setup();
    vi.mocked(aiApi.searchTasks).mockRejectedValue(new Error('Service unavailable'));

    renderWithProviders(<AIAssistantPage />, '/ai-assistant');

    await user.type(screen.getByLabelText(/ask about your tasks/i), 'Overdue tasks');
    await user.click(screen.getByRole('button', { name: /ask ai/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/service unavailable/i);
    });
  });
});
