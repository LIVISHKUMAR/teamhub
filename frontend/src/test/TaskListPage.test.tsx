import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskListPage } from '../pages/TaskListPage';
import { taskApi } from '../services/api/task/taskApi';
import { userApi } from '../services/api/userApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/task/taskApi', () => ({
  taskApi: {
    list: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../services/api/userApi', () => ({
  userApi: {
    listAssignable: vi.fn(),
  },
}));

describe('TaskListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(userApi.listAssignable).mockResolvedValue([]);
  });

  it('renders task list, supports keyword filtering, and handles pagination', async () => {
    const user = userEvent.setup();
    vi.mocked(taskApi.list).mockResolvedValue({
      content: [
        {
          id: 'task-1',
          title: 'Fix Login Bug',
          description: 'Handle 401 cleanly',
          assignedTo: null,
          createdBy: { id: 'u1', fullName: 'Admin', email: 'admin@teamhub.local' },
          category: 'Bug',
          priority: 'HIGH',
          status: 'OPEN',
          dueDate: null,
          createdAt: '2026-12-11T10:00:00Z',
          updatedAt: '2026-12-11T10:00:00Z',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 15,
      totalPages: 2,
      first: true,
      last: false,
    });

    renderWithProviders(<TaskListPage />, '/tasks');

    await waitFor(() => {
      expect(screen.getByText('Fix Login Bug')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search title or description/i), 'Login');
    await waitFor(() => {
      expect(taskApi.list).toHaveBeenCalledWith(expect.objectContaining({ keyword: 'Login', page: 0 }));
    });

    const nextPageBtn = screen.getByRole('button', { name: /go to next page/i });
    await user.click(nextPageBtn);
    await waitFor(() => {
      expect(taskApi.list).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
    });
  });

  it('displays error alert when task loading fails', async () => {
    vi.mocked(taskApi.list).mockRejectedValue(new Error('Network error'));

    renderWithProviders(<TaskListPage />, '/tasks');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/network error/i);
    });
  });
});
