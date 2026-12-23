import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskForm } from '../components/tasks/TaskForm';
import { aiApi } from '../services/api/ai/aiApi';
import { userApi } from '../services/api/userApi';
import { renderWithProviders } from './testUtils';

vi.mock('../services/api/userApi', () => ({
  userApi: {
    listAssignable: vi.fn(),
  },
}));

vi.mock('../services/api/ai/aiApi', () => ({
  aiApi: {
    suggestTask: vi.fn(),
  },
}));

describe('TaskForm and AI Suggestions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(userApi.listAssignable).mockResolvedValue([]);
  });

  it('validates required title on submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderWithProviders(
      <TaskForm submitLabel="Create Task" isSubmitting={false} onSubmit={onSubmit} onCancel={vi.fn()} />
    );

    await user.click(screen.getByRole('button', { name: /create task/i }));

    await waitFor(() => {
      expect(screen.getByText(/task title is required/i)).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('generates AI suggestions, accepts them into form fields, and supports rejection', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    vi.mocked(aiApi.suggestTask).mockResolvedValue({
      aiAvailable: true,
      message: null,
      category: 'Performance',
      priority: 'HIGH',
      complexity: 'MEDIUM',
      estimatedEffort: '2-3 days',
      suggestedDueDateRange: 'Within 3-5 working days',
      reasoning: 'Impacts dashboard query latency.',
    });

    renderWithProviders(
      <TaskForm submitLabel="Create Task" isSubmitting={false} onSubmit={onSubmit} onCancel={vi.fn()} />
    );

    await user.type(screen.getByLabelText(/title/i), 'Slow dashboard queries');
    await user.type(screen.getByLabelText(/description/i), 'Queries take over 2 seconds.');
    await user.click(screen.getByRole('button', { name: /generate ai suggestions/i }));

    await waitFor(() => {
      expect(screen.getByText('Performance')).toBeInTheDocument();
      expect(screen.getByText('2-3 days')).toBeInTheDocument();
      expect(screen.getByText(/impacts dashboard query latency/i)).toBeInTheDocument();
    });

    // Reject leaves category empty
    await user.click(screen.getByRole('button', { name: /reject/i }));
    expect(screen.getByLabelText(/category/i)).toHaveValue('');

    // Generate again and Accept populates category and priority without auto-saving
    await user.click(screen.getByRole('button', { name: /generate ai suggestions/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /accept/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /accept/i }));

    expect(screen.getByLabelText(/category/i)).toHaveValue('Performance');
    expect(onSubmit).not.toHaveBeenCalled();

    // Explicit save submits the form
    await user.click(screen.getByRole('button', { name: /create task/i }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });
});
