import { createTheme } from '@mui/material/styles';

const RED = '#d71920';

export function buildTheme(mode) {
  const dark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: { main: RED, contrastText: '#ffffff' },
      secondary: { main: dark ? '#f5b942' : '#111827' },
      background: {
        default: dark ? '#080b12' : '#f5f6f8',
        paper: dark ? '#101623' : '#ffffff',
      },
      text: {
        primary: dark ? '#f3f4f6' : '#111827',
        secondary: dark ? '#9aa4b2' : '#5b6472',
      },
      divider: dark ? 'rgba(255,255,255,0.09)' : 'rgba(17,24,39,0.09)',
    },
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: '"Noto Sans Thai", "Inter", "Helvetica", "Arial", sans-serif',
      h3: { fontWeight: 800, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.01em' },
      button: { fontWeight: 700, textTransform: 'none' },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 999, paddingInline: 22, minHeight: 44 },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
    },
  });
}