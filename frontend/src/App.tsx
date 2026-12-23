import { Box, CssBaseline } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { ThemeModeProvider } from './app/ThemeModeContext';
import { ToastProvider } from './app/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { GlobalBackground } from './components/common/GlobalBackground';
import { AppLayout } from './components/layout/AppLayout';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { BoardViewPage } from './pages/BoardViewPage';
import { CalendarPage } from './pages/CalendarPage';
import { CreateTaskPage } from './pages/CreateTaskPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditTaskPage } from './pages/EditTaskPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { TaskDetailsPage } from './pages/TaskDetailsPage';
import { TaskListPage } from './pages/TaskListPage';
import { TeamMembersPage } from './pages/TeamMembersPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <ThemeModeProvider>
      <CssBaseline />
      <GlobalBackground />
      <Box sx={{ position: 'relative', zIndex: 1, minHeight: '100vh' }}>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <AuthProvider>
                <BrowserRouter>
                  <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    <Route element={<ProtectedRoute />}>
                      <Route element={<AppLayout />}>
                        <Route path="/" element={<DashboardPage />} />
                        <Route path="/my-tasks" element={<TaskListPage myTasksOnly />} />
                        <Route path="/tasks" element={<TaskListPage />} />
                        <Route path="/tasks/new" element={<CreateTaskPage />} />
                        <Route path="/tasks/:id" element={<TaskDetailsPage />} />
                        <Route path="/tasks/:id/edit" element={<EditTaskPage />} />
                        <Route path="/board" element={<BoardViewPage />} />
                        <Route path="/calendar" element={<CalendarPage />} />
                        <Route path="/ai-assistant" element={<AIAssistantPage />} />
                        <Route path="/team" element={<TeamMembersPage />} />
                        <Route path="/admin/users" element={<TeamMembersPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                      </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BrowserRouter>
              </AuthProvider>
            </ToastProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </Box>
    </ThemeModeProvider>
  );
}
