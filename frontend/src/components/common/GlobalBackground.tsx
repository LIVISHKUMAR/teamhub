import { Box } from '@mui/material';
import { useThemeMode } from '../../app/ThemeModeContext';

export function GlobalBackground() {
  const { mode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        bgcolor: isDark ? '#0B1120' : '#F8FAFC',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/bg-mountains.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          opacity: isDark ? 0.55 : 0.45,
          filter: isDark
            ? 'invert(0.9) hue-rotate(195deg) contrast(1.25) brightness(0.85) saturate(0.8)'
            : 'brightness(1.03) saturate(0.9)',
          transition: 'opacity 0.3s ease, filter 0.3s ease',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: isDark
            ? 'linear-gradient(180deg, rgba(11, 17, 32, 0.45) 0%, rgba(15, 23, 42, 0.32) 100%)'
            : 'linear-gradient(180deg, rgba(248, 250, 252, 0.70) 0%, rgba(248, 250, 252, 0.46) 100%)',
        }}
      />
    </Box>
  );
}
