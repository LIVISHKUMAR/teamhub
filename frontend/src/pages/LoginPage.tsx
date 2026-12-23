import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowForward as ArrowIcon,
  DarkModeOutlined as MoonIcon,
  LightModeOutlined as SunIcon,
  VerifiedUserOutlined as ShieldIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link as MuiLink,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { useThemeMode } from '../app/ThemeModeContext';
import { useToast } from '../app/ToastContext';
import { TeamHubLogo } from '../components/common/TeamHubLogo';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';
import { extractErrorMessage } from '../services/api/axiosClient';

export function LoginPage() {
  const { login } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setErrorMsg(null);
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Invalid email or password'));
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'transparent',
      }}
    >

      {/* Top Bar */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          px: { xs: 2.5, sm: 5 },
          py: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TeamHubLogo size={30} />

        <IconButton
          onClick={toggleMode}
          aria-label="Toggle theme"
          sx={{
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            p: 0.9,
          }}
        >
          {mode === 'dark' ? <SunIcon fontSize="small" /> : <MoonIcon fontSize="small" />}
        </IconButton>
      </Box>

      {/* Center Card */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          px: 2,
          my: 2,
        }}
      >
        <Card
          sx={{
            maxWidth: 420,
            width: '100%',
            borderRadius: 3.5,
            boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.12)',
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.6,
                  px: 1.5,
                  py: 0.45,
                  borderRadius: '999px',
                  bgcolor: mode === 'dark' ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
                  border: '1px solid',
                  borderColor: mode === 'dark' ? 'rgba(129, 140, 248, 0.3)' : 'rgba(79, 70, 229, 0.18)',
                  color: mode === 'dark' ? '#A5B4FC' : '#4338CA',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                <ShieldIcon sx={{ fontSize: 14 }} />
                Enterprise Workspace
              </Box>
            </Box>

            <Typography variant="h5" textAlign="center" fontWeight={700} gutterBottom>
              Sign in to TeamHub
            </Typography>
            <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mb: 3 }}>
            </Typography>

            {errorMsg && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMsg}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Typography variant="caption" fontWeight={600} color="text.primary" sx={{ display: 'block', mb: 0.6 }}>
                Work email
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="email"
                autoComplete="email"
                placeholder="alex.morgan@acmeproduct.io"
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
                sx={{ mb: 2 }}
              />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
                <Typography variant="caption" fontWeight={600} color="text.primary">
                  Password
                </Typography>
                <MuiLink
                  component="button"
                  type="button"
                  variant="caption"
                  underline="hover"
                  onClick={() =>
                    showToast('Contact your workspace administrator to reset your password.', 'info')
                  }
                  sx={{ fontWeight: 600, color: mode === 'dark' ? '#818CF8' : '#4F46E5' }}
                >
                  Forgot password?
                </MuiLink>
              </Box>
              <TextField
                fullWidth
                size="small"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••••"
                {...register('password')}
                error={!!errors.password}
                helperText={errors.password?.message}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          edge="end"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label="toggle password visibility"
                          sx={{ color: 'text.secondary' }}
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ mb: 1.5 }}
              />

              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="caption" color="text.secondary">
                    Keep me signed in for 30 days
                  </Typography>
                }
                sx={{ mb: 2 }}
              />

              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                endIcon={<ArrowIcon fontSize="small" />}
                disabled={isSubmitting}
                sx={{ py: 1.15 }}
              >
                {isSubmitting ? 'Signing in...' : 'Sign in to TeamHub'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Typography variant="caption" color="text.secondary" sx={{ mt: 2.5 }}>
          New to TeamHub?{' '}
          <MuiLink
            component={Link}
            to="/register"
            underline="hover"
            fontWeight={600}
            sx={{ color: mode === 'dark' ? '#818CF8' : '#4F46E5' }}
          >
            Request workspace access
          </MuiLink>
        </Typography>
      </Box>

      {/* Footer */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          px: { xs: 2.5, sm: 5 },
          py: 2.5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Typography variant="caption" color="text.secondary">
          © 2026 TeamHub Inc. All rights reserved.
        </Typography>
        <Box sx={{ display: 'flex', gap: 3 }}>
          {['Security', 'Privacy Policy', 'Help Center'].map((item) => (
            <Typography
              key={item}
              variant="caption"
              color="text.secondary"
              sx={{ cursor: 'pointer', '&:hover': { color: 'text.primary' } }}
              onClick={() => showToast(`${item} documentation is managed by your workspace admin.`, 'info')}
            >
              {item}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
