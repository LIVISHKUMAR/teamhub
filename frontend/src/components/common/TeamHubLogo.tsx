import { Box, Typography } from '@mui/material';
import { useId } from 'react';

interface TeamHubLogoProps {
  size?: number;
  showText?: boolean;
}

export function TeamHubLogo({ size = 30, showText = true }: TeamHubLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradMain = `th-grad-${uid}`;
  const gradAlt = `th-grad-alt-${uid}`;

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.15, userSelect: 'none' }}>
      <Box
        component="svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
      >
        <defs>
          <linearGradient id={gradMain} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="48%" stopColor="#7C5CFA" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient id={gradAlt} x1="56" y1="10" x2="10" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="55%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>
        </defs>
        <rect x="20" y="6" width="24" height="52" rx="12" stroke={`url(#${gradMain})`} strokeWidth="4.4" />
        <rect
          x="20"
          y="6"
          width="24"
          height="52"
          rx="12"
          transform="rotate(60 32 32)"
          stroke={`url(#${gradAlt})`}
          strokeWidth="4.4"
        />
        <rect
          x="20"
          y="6"
          width="24"
          height="52"
          rx="12"
          transform="rotate(120 32 32)"
          stroke={`url(#${gradMain})`}
          strokeWidth="4.4"
        />
      </Box>
      {showText && (
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            fontSize: '1.12rem',
            letterSpacing: '-0.025em',
            color: 'text.primary',
            lineHeight: 1,
          }}
        >
          TeamHub
        </Typography>
      )}
    </Box>
  );
}
