import { createTheme } from '@mui/material/styles';

export function createAppTheme(mode: 'light' | 'dark' = 'light') {
  const isDark = mode === 'dark';
  const inputBg = isDark ? '#141E30' : '#FFFFFF';
  const textPrimary = isDark ? '#F1F5F9' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#475569';
  const linkColor = isDark ? '#818CF8' : '#4F46E5';
  const dividerColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(203, 213, 225, 0.85)';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? '#6366F1' : '#4F46E5',
        light: isDark ? '#A5B4FC' : '#818CF8',
        dark: isDark ? '#4F46E5' : '#4338CA',
        contrastText: '#FFFFFF',
      },
      secondary: {
        main: isDark ? '#38BDF8' : '#2563EB',
      },
      background: {
        default: isDark ? '#0B1120' : '#F8FAFC',
        paper: isDark ? 'rgba(17, 24, 39, 0.86)' : 'rgba(255, 255, 255, 0.92)',
      },
      text: {
        primary: textPrimary,
        secondary: textSecondary,
        disabled: isDark ? '#64748B' : '#94A3B8',
      },
      divider: dividerColor,
      success: { main: isDark ? '#22C55E' : '#16A34A' },
      warning: { main: isDark ? '#F59E0B' : '#D97706' },
      error: { main: isDark ? '#EF4444' : '#DC2626' },
    },
    typography: {
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      h4: { fontWeight: 700, fontSize: '1.65rem', letterSpacing: '-0.02em', color: textPrimary },
      h5: { fontWeight: 700, letterSpacing: '-0.015em', color: textPrimary },
      h6: { fontWeight: 600, fontSize: '1.05rem', color: textPrimary },
      subtitle1: { fontWeight: 600, color: textPrimary },
      subtitle2: { fontWeight: 600, color: textSecondary },
      body1: { color: textPrimary },
      body2: { color: textSecondary },
      caption: { color: textSecondary },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: `
          :root {
            color-scheme: ${mode};
          }
          body {
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            color: ${textPrimary};
          }
          input:-webkit-autofill,
          input:-webkit-autofill:hover,
          input:-webkit-autofill:focus,
          input:-webkit-autofill:active,
          textarea:-webkit-autofill,
          select:-webkit-autofill {
            -webkit-box-shadow: 0 0 0 1000px ${inputBg} inset !important;
            box-shadow: 0 0 0 1000px ${inputBg} inset !important;
            -webkit-text-fill-color: ${textPrimary} !important;
            caret-color: ${textPrimary} !important;
            transition: background-color 99999s ease-in-out 0s, color 99999s ease-in-out 0s !important;
          }
        `,
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backdropFilter: 'blur(12px)',
            boxShadow: isDark
              ? '0 8px 24px rgba(0, 0, 0, 0.48)'
              : '0 2px 10px rgba(15, 23, 42, 0.06)',
            border: `1px solid ${dividerColor}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: inputBg,
            borderRadius: 9,
            overflow: 'hidden',
            color: textPrimary,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(148, 163, 184, 0.24)' : '#CBD5E1',
              transition: 'border-color 0.15s ease',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(148, 163, 184, 0.45)' : '#94A3B8',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? '#818CF8' : '#4F46E5',
              borderWidth: '1.5px',
            },
            '&.Mui-focused': {
              boxShadow: isDark
                ? '0 0 0 3px rgba(129, 140, 248, 0.18)'
                : '0 0 0 3px rgba(79, 70, 229, 0.12)',
            },
          },
          input: {
            color: textPrimary,
            '&::placeholder': {
              color: isDark ? '#64748B' : '#94A3B8',
              opacity: 1,
            },
            '&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus, &:-webkit-autofill:active': {
              WebkitBoxShadow: `0 0 0 1000px ${inputBg} inset !important`,
              WebkitTextFillColor: `${textPrimary} !important`,
              caretColor: textPrimary,
              transition: 'background-color 99999s ease-in-out 0s',
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: textSecondary,
            '&.Mui-focused': {
              color: linkColor,
            },
          },
        },
      },
      MuiLink: {
        styleOverrides: {
          root: {
            color: linkColor,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          },
          containedPrimary: {
            backgroundColor: '#5246E5',
            color: '#FFFFFF',
            '&:hover': {
              backgroundColor: isDark ? '#6366F1' : '#4338CA',
            },
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? '#111827' : '#FFFFFF',
            border: `1px solid ${dividerColor}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? '#111827' : '#FFFFFF',
            border: `1px solid ${dividerColor}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            color: textPrimary,
            borderBottom: `1px solid ${dividerColor}`,
          },
          head: {
            fontSize: '0.75rem',
            fontWeight: 600,
            color: textSecondary,
            backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
            borderBottom: `1px solid ${dividerColor}`,
          },
        },
      },
    },
  });
}

export const theme = createAppTheme('light');
