import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskDetailsPage } from '../pages/TaskDetailsPage';
import { aiApi } from '../services/api/ai/aiApi';
import { taskApi } from '../services/api/task/taskApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/task/taskApi', () => ({
  taskApi: {
    getById: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../services/api/ai/aiApi', () => ({
  aiApi: {
    summarizeTask: vi.fn(),
  },
}));

describe('TaskDetailsPage AI Summary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(taskApi.getById).mockResolvedValue({
      id: 'task-123',
      title: 'Implement Rate Limiting',
      description: 'Protect auth endpoints from brute-force attacks.',
      assignedTo: null,
      createdBy: { id: 'u1', fullName: 'Admin', email: 'admin@teamhub.local' },
      category: 'Security',
      priority: 'CRITICAL',
      status: 'OPEN',
      dueDate: null,
      createdAt: '2026-12-11T10:00:00Z',
      updatedAt: '2026-12-11T10:00:00Z',
    });
  });

  it('generates and displays structured AI summary', async () => {
    const user = userEvent.setup();
    vi.mocked(aiApi.summarizeTask).mockResolvedValue({
      aiAvailable: true,
      message: null,
      whatNeedsToBeDone: 'Add rate limiting middleware to login and register routes.',
      whyRequired: 'Prevents credential stuffing and brute-force attacks.',
      importantActivities: ['Configure bucket limits', 'Add integration tests'],
      expectedOutcome: 'Auth endpoints reject excessive requests with 429.',
    });

    renderWithProviders(
      <Routes>
        <Route path="/tasks/:id" element={<TaskDetailsPage />} />
      </Routes>,
      '/tasks/task-123'
    );

    await waitFor(() => {
      expect(screen.getByText('Implement Rate Limiting')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /generate ai summary/i }));

    await waitFor(() => {
      expect(screen.getByText(/add rate limiting middleware/i)).toBeInTheDocument();
      expect(screen.getByText(/prevents credential stuffing/i)).toBeInTheDocument();
      expect(screen.getByText(/configure bucket limits/i)).toBeInTheDocument();
    });
  });
});
