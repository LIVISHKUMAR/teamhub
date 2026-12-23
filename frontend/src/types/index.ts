export type Role = string;
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
export type Complexity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface PermissionDto {
  id: string;
  name: string;
  description: string;
}

export interface RoleDto {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  systemRole: boolean;
  permissions: string[];
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  permissions?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  active: boolean;
  assignedCount: number;
  completedCount: number;
  workloadPercent: number;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: User;
}

export interface TaskUserSummary {
  id: string;
  fullName: string;
  email: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assignedTo: TaskUserSummary | null;
  createdBy: TaskUserSummary;
  category: string | null;
  priority: Priority;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskActivityLog {
  id: string;
  actorName: string;
  action: string;
  details: string | null;
  createdAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  assignedToId?: string | null;
  category?: string;
  priority: Priority;
  status?: TaskStatus;
  dueDate?: string | null;
}

export interface UpdateTaskPayload extends CreateTaskPayload {
  status: TaskStatus;
}

export interface TaskFilterParams {
  keyword?: string;
  status?: TaskStatus | '';
  priority?: Priority | '';
  assignedTo?: string;
  overdueOnly?: boolean;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface DashboardSummary {
  totalTasks: number;
  openTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
}

export interface DistributionItem {
  name: string;
  count: number;
}

export interface CompletionOverviewPoint {
  dateLabel: string;
  completed: number;
  created: number;
}

export interface TaskSuggestionResponse {
  aiAvailable: boolean;
  message: string | null;
  category: string | null;
  priority: Priority | null;
  complexity: Complexity | null;
  estimatedEffort: string | null;
  suggestedDueDateRange: string | null;
  reasoning: string | null;
}

export interface TaskSummaryResponse {
  aiAvailable: boolean;
  message: string | null;
  whatNeedsToBeDone: string | null;
  whyRequired: string | null;
  importantActivities: string[];
  expectedOutcome: string | null;
}

export interface InterpretedFilter {
  keyword: string | null;
  status: TaskStatus | null;
  priority: Priority | null;
  assignedUser: string | null;
  overdueOnly: boolean;
  sortBy: string;
  sortDirection: 'ASC' | 'DESC';
}

export interface NaturalLanguageSearchResponse {
  aiAvailable: boolean;
  query: string;
  interpretation: InterpretedFilter | null;
  tasks: Task[];
  explanation: string;
  intent?: 'TASK_SEARCH' | 'GENERAL_CHAT';
}

export interface AIStatusResponse {
  provider: string;
  model: string;
  connected: boolean;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}
