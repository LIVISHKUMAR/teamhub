import {
  Add as AddIcon,
  AutoAwesome as AiIcon,
  CalendarMonth as CalendarIcon,
  CheckCircleOutline as MyTasksIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  DarkModeOutlined as MoonIcon,
  DashboardOutlined as DashboardIcon,
  FormatListBulleted as AllTasksIcon,
  GroupOutlined as TeamIcon,
  HelpOutline as HelpIcon,
  LightModeOutlined as SunIcon,
  Logout as LogoutIcon,
  Menu as MenuIcon,
  NotificationsNone as BellIcon,
  Search as SearchIcon,
  SettingsOutlined as SettingsIcon,
  ViewKanbanOutlined as BoardIcon,
} from '@mui/icons-material';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { useThemeMode } from '../../app/ThemeModeContext';
import { dashboardApi } from '../../services/api/dashboardApi';
import { taskApi } from '../../services/api/task/taskApi';
import { getAvatarColor, getInitials } from '../../utils/taskFormatters';
import { TeamHubLogo } from '../common/TeamHubLogo';
import { CreateTaskModal } from '../tasks/CreateTaskModal';

const DRAWER_WIDTH = 240;
const COLLAPSED_DRAWER_WIDTH = 74;

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/my-tasks': 'My Tasks',
  '/tasks': 'All Tasks',
  '/tasks/new': 'Create New Task',
  '/board': 'Board View',
  '/calendar': 'Calendar',
  '/ai-assistant': 'AI Assistant',
  '/team': 'Team Members',
  '/admin/users': 'Team Members',
  '/settings': 'Settings',
};

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('teamhub_sidebar_collapsed') === 'true';
  });
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('teamhub_sidebar_collapsed', String(next));
      return next;
    });
  };
  const currentDrawerWidth = collapsed ? COLLAPSED_DRAWER_WIDTH : DRAWER_WIDTH;
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifAnchor, setNotifAnchor] = useState<HTMLButtonElement | null>(null);

  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const location = useLocation();
  const navigate = useNavigate();

  const summaryQuery = useQuery({
    queryKey: ['sidebar-counts', 'summary'],
    queryFn: dashboardApi.getSummary,
  });

  const myTasksCountQuery = useQuery({
    queryKey: ['sidebar-counts', 'my-tasks', user?.id],
    queryFn: () => taskApi.list({ assignedTo: user?.id, page: 0, size: 1 }),
    enabled: !!user?.id,
  });

  const overdueQuery = useQuery({
    queryKey: ['dashboard', 'overdue'],
    queryFn: dashboardApi.getOverdueTasks,
  });

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <DashboardIcon fontSize="small" /> },
    {
      label: 'My Tasks',
      path: '/my-tasks',
      icon: <MyTasksIcon fontSize="small" />,
      badge: myTasksCountQuery.data?.totalElements,
    },
    {
      label: 'All Tasks',
      path: '/tasks',
      icon: <AllTasksIcon fontSize="small" />,
      badge: summaryQuery.data?.totalTasks,
    },
    { label: 'Board View', path: '/board', icon: <BoardIcon fontSize="small" /> },
    { label: 'Calendar', path: '/calendar', icon: <CalendarIcon fontSize="small" /> },
    { label: 'AI Assistant', path: '/ai-assistant', icon: <AiIcon fontSize="small" /> },
    { label: 'Team Members', path: '/team', icon: <TeamIcon fontSize="small" /> },
    { label: 'Settings', path: '/settings', icon: <SettingsIcon fontSize="small" /> },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    navigate(q ? `/tasks?keyword=${encodeURIComponent(q)}` : '/tasks');
  };

  const pageLabel =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/tasks/') ? 'Task Details' : 'Dashboard');

  const renderDrawerContent = (isCollapsed: boolean) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper', overflowX: 'hidden' }}>
      <Box
        sx={{
          px: isCollapsed ? 1 : 2,
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: 0.5,
          minHeight: 64,
        }}
      >
        <TeamHubLogo size={isCollapsed ? 28 : 30} showText={!isCollapsed} />
        {!isCollapsed && (
          <Tooltip title="Collapse sidebar" placement="right">
            <IconButton
              size="small"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                color: 'text.secondary',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1.5,
                p: 0.4,
              }}
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
      {isCollapsed && (
        <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center', mb: 1 }}>
          <Tooltip title="Expand sidebar" placement="right">
            <IconButton
              size="small"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              sx={{
                color: 'text.secondary',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1.5,
                p: 0.4,
              }}
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <List sx={{ flexGrow: 1, px: isCollapsed ? 1 : 1.5, pt: 0 }}>
        {navItems.map((item) => {
          const active =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);
          return (
            <Tooltip key={item.path} title={isCollapsed ? item.label : ''} placement="right" arrow>
              <ListItemButton
                selected={active}
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 2,
                  mb: 0.4,
                  py: 0.85,
                  px: isCollapsed ? 1 : 1.5,
                  justifyContent: isCollapsed ? 'center' : 'flex-start',
                  '&.Mui-selected': {
                    bgcolor: mode === 'dark' ? 'rgba(99, 102, 241, 0.2)' : '#F1EFFF',
                    color: mode === 'dark' ? '#A5B4FC' : '#4F46E5',
                    '& .MuiListItemIcon-root': { color: mode === 'dark' ? '#A5B4FC' : '#4F46E5' },
                    '&:hover': { bgcolor: mode === 'dark' ? 'rgba(99, 102, 241, 0.28)' : '#EAE6FF' },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: isCollapsed ? 0 : 34,
                    color: 'text.secondary',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {!isCollapsed && (
                  <>
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{ fontWeight: active ? 600 : 500, fontSize: 13.5 }}
                    />
                    {item.badge !== undefined && (
                      <Box
                        sx={{
                          px: 0.9,
                          py: 0.15,
                          borderRadius: '999px',
                          bgcolor: mode === 'dark' ? '#1E293B' : '#F1F5F9',
                          color: 'text.secondary',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                        }}
                      >
                        {item.badge}
                      </Box>
                    )}
                  </>
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      <Box sx={{ p: isCollapsed ? 1 : 1.75 }}>
        <Tooltip title={isCollapsed ? 'Help and Support' : ''} placement="right" arrow>
          <ListItemButton
            onClick={() => navigate('/settings')}
            sx={{
              borderRadius: 2,
              py: 0.75,
              px: isCollapsed ? 1 : 1.25,
              mb: 1,
              justifyContent: isCollapsed ? 'center' : 'flex-start',
            }}
          >
            <ListItemIcon sx={{ minWidth: isCollapsed ? 0 : 32, color: 'text.secondary', justifyContent: 'center' }}>
              <HelpIcon fontSize="small" />
            </ListItemIcon>
            {!isCollapsed && (
              <ListItemText
                primary="Help and Support"
                primaryTypographyProps={{ fontSize: 13, color: 'text.secondary', fontWeight: 500 }}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {user && (
          <Box
            sx={{
              p: isCollapsed ? 0.75 : 1.25,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              flexDirection: isCollapsed ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: isCollapsed ? 0.75 : 0,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
              <Tooltip title={isCollapsed ? `${user.fullName} (${user.role})` : ''} placement="right">
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    bgcolor: getAvatarColor(user.fullName),
                  }}
                >
                  {getInitials(user.fullName)}
                </Avatar>
              </Tooltip>
              {!isCollapsed && (
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" fontWeight={700} noWrap display="block">
                    {user.fullName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: '0.68rem' }}>
                    {user.role === 'ADMIN' ? 'Product Lead' : 'Team Member'}
                  </Typography>
                </Box>
              )}
            </Box>
            <Tooltip title="Logout" placement="right">
              <IconButton size="small" onClick={handleLogout} aria-label="Logout" sx={{ color: 'text.secondary' }}>
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Box>
    </Box>
  );

  const overdueCount = overdueQuery.data?.length ?? 0;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'transparent' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${currentDrawerWidth}px)` },
          ml: { md: `${currentDrawerWidth}px` },
          transition: 'width 0.2s ease, margin-left 0.2s ease',
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: mode === 'dark' ? 'rgba(17, 24, 39, 0.76)' : 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Toolbar sx={{ gap: 1.5, minHeight: '64px !important' }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ display: { md: 'none' } }}
            aria-label="open navigation menu"
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            TeamHub &nbsp;&gt;&nbsp;{' '}
            <Box component="span" color="text.primary" fontWeight={600}>
              {pageLabel}
            </Box>
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          <Box
            component="form"
            onSubmit={handleGlobalSearchSubmit}
            sx={{ display: { xs: 'none', sm: 'block' }, width: 240 }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Search tasks, IDs, or members..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                  sx: { fontSize: '0.8rem', borderRadius: 2, bgcolor: 'background.default' },
                },
              }}
            />
          </Box>

          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setCreateModalOpen(true)}
            sx={{ px: 1.75, py: 0.85, whiteSpace: 'nowrap' }}
          >
            Quick Task
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<AiIcon fontSize="small" />}
            onClick={() => navigate('/ai-assistant')}
            sx={{
              bgcolor: mode === 'dark' ? 'rgba(82,70,229,0.16)' : '#F5F3FF',
              borderColor: '#DDD6FE',
              color: '#5246E5',
              py: 0.8,
              display: { xs: 'none', sm: 'inline-flex' },
            }}
          >
            AI
          </Button>

          <IconButton
            size="small"
            onClick={toggleMode}
            aria-label="Toggle theme"
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 0.85 }}
          >
            {mode === 'dark' ? <SunIcon fontSize="small" /> : <MoonIcon fontSize="small" />}
          </IconButton>

          <IconButton
            size="small"
            onClick={(e) => setNotifAnchor(e.currentTarget)}
            aria-label="Notifications"
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 0.85 }}
          >
            <Badge color="error" variant="dot" invisible={overdueCount === 0}>
              <BellIcon fontSize="small" />
            </Badge>
          </IconButton>

          {user && (
            <Avatar
              sx={{
                width: 32,
                height: 32,
                fontSize: '0.78rem',
                fontWeight: 700,
                bgcolor: getAvatarColor(user.fullName),
                cursor: 'pointer',
              }}
              onClick={() => navigate('/settings')}
            >
              {getInitials(user.fullName)}
            </Avatar>
          )}
        </Toolbar>
      </AppBar>

      <Popover
        open={Boolean(notifAnchor)}
        anchorEl={notifAnchor}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ p: 2, width: 300 }}>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>
            Notifications ({overdueCount} overdue)
          </Typography>
          <Divider sx={{ mb: 1 }} />
          {overdueCount === 0 ? (
            <Typography variant="body2" color="text.secondary">
              All caught up! No overdue tasks.
            </Typography>
          ) : (
            (overdueQuery.data ?? []).slice(0, 4).map((t) => (
              <Box
                key={t.id}
                onClick={() => {
                  setNotifAnchor(null);
                  navigate(`/tasks/${t.id}`);
                }}
                sx={{ py: 0.75, cursor: 'pointer', '&:hover': { opacity: 0.75 } }}
              >
                <Typography variant="body2" fontWeight={600} noWrap>
                  {t.title}
                </Typography>
                <Typography variant="caption" color="error.main">
                  Overdue ({t.priority})
                </Typography>
              </Box>
            ))
          )}
        </Box>
      </Popover>

      <Box
        component="nav"
        sx={{
          width: { md: currentDrawerWidth },
          flexShrink: { md: 0 },
          transition: 'width 0.2s ease',
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
          }}
        >
          {renderDrawerContent(false)}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: currentDrawerWidth,
              transition: 'width 0.2s ease',
              overflowX: 'hidden',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
          open
        >
          {renderDrawerContent(collapsed)}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${currentDrawerWidth}px)` },
          transition: 'width 0.2s ease',
          mt: 8,
        }}
      >
        <Outlet context={{ openCreateModal: () => setCreateModalOpen(true) }} />
      </Box>

      <CreateTaskModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} />
    </Box>
  );
}
