import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowForward as ArrowIcon,
  DarkModeOutlined as MoonIcon,
  LightModeOutlined as SunIcon,
  VerifiedUserOutlined as ShieldIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  Link as MuiLink,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { useThemeMode } from '../app/ThemeModeContext';
import { TeamHubLogo } from '../components/common/TeamHubLogo';
import { registerSchema, type RegisterFormValues } from '../schemas/authSchemas';
import { extractErrorMessage } from '../services/api/axiosClient';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setErrorMsg(null);
    try {
      await registerUser(values.fullName, values.email, values.password);
      navigate('/');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        bgcolor: 'transparent',
      }}
    >
      <Box sx={{ px: { xs: 2.5, sm: 5 }, py: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TeamHubLogo size={30} />
        <IconButton
          onClick={toggleMode}
          aria-label="Toggle theme"
          sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 0.9 }}
        >
          {mode === 'dark' ? <SunIcon fontSize="small" /> : <MoonIcon fontSize="small" />}
        </IconButton>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', px: 2, my: 2 }}>
        <Card sx={{ maxWidth: 440, width: '100%', borderRadius: 3.5, boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.12)' }}>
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
              Request Workspace Access
            </Typography>
            <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mb: 3 }}>
              Create your TeamHub account to collaborate with your team.
            </Typography>

            {errorMsg && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMsg}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <Typography variant="caption" fontWeight={600} color="text.primary" sx={{ display: 'block', mb: 0.5 }}>
                Full Name
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Alex Morgan"
                {...register('fullName')}
                error={!!errors.fullName}
                helperText={errors.fullName?.message}
                sx={{ mb: 1.75 }}
              />

              <Typography variant="caption" fontWeight={600} color="text.primary" sx={{ display: 'block', mb: 0.5 }}>
                Work Email
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="email"
                placeholder="alex@acmeproduct.io"
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
                sx={{ mb: 1.75 }}
              />

              <Typography variant="caption" fontWeight={600} color="text.primary" sx={{ display: 'block', mb: 0.5 }}>
                Password
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="password"
                {...register('password')}
                error={!!errors.password}
                helperText={errors.password?.message}
                sx={{ mb: 1.75 }}
              />

              <Typography variant="caption" fontWeight={600} color="text.primary" sx={{ display: 'block', mb: 0.5 }}>
                Confirm Password
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="password"
                {...register('confirmPassword')}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword?.message}
                sx={{ mb: 2.5 }}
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
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Typography variant="caption" color="text.secondary" sx={{ mt: 2.5 }}>
          Already have an account?{' '}
          <MuiLink
            component={Link}
            to="/login"
            underline="hover"
            fontWeight={600}
            sx={{ color: mode === 'dark' ? '#818CF8' : '#4F46E5' }}
          >
            Sign in to TeamHub
          </MuiLink>
        </Typography>
      </Box>

      <Box sx={{ px: { xs: 2.5, sm: 5 }, py: 2.5 }}>
        <Typography variant="caption" color="text.secondary">
          © 2026 TeamHub Inc. All rights reserved.
        </Typography>
      </Box>
    </Box>
  );
}
