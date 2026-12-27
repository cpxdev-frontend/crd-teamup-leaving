import { useEffect, useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Button,
  CssBaseline,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { ThemeProvider } from '@mui/material/styles';
import {
  Link as RouterLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import AddLeave from './pages/AddLeave';
import { buildTheme } from './theme';

function getInitialMode() {
  const saved = localStorage.getItem('crd-chg-leave-mode');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

const NAV_ITEMS = [
  { to: '/', label: 'ภาพรวม', icon: DashboardIcon },
  { to: '/addleave', label: 'แจ้งลา', icon: EditCalendarIcon },
];

export default function App() {
  const [mode, setMode] = useState(getInitialMode);
  const theme = useMemo(() => buildTheme(mode), [mode]);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  const toggleMode = () => {
    setMode((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('crd-chg-leave-mode', next);
      return next;
    });
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="th">
        <Box
          sx={{
            minHeight: '100vh',
            bgcolor: 'background.default',
            backgroundImage:
              mode === 'dark'
                ? 'radial-gradient(circle at 15% 0%, rgba(215,25,32,0.18), transparent 36%)'
                : 'radial-gradient(circle at 15% 0%, rgba(215,25,32,0.08), transparent 36%)',
          }}
        >
          <AppBar
            position="sticky"
            color="transparent"
            elevation={0}
            sx={{
              pt: 'env(safe-area-inset-top, 0px)',
              backdropFilter: 'blur(14px)',
              borderBottom: '1px solid',
              borderColor: 'divider',
              bgcolor: mode === 'dark'
                ? 'rgba(8,11,18,0.75)'
                : 'rgba(245,246,248,0.8)',
            }}
          >
            <Toolbar sx={{ gap: 1.5 }}>
              <Box
                component={RouterLink}
                to="/"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  color: 'inherit',
                  textDecoration: 'none',
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    flexShrink: 0,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'primary.main',
                    color: '#fff',
                  }}
                >
                  <EventAvailableIcon fontSize="small" />
                </Box>
                <Box sx={{ display: { xs: 'none', sm: 'block' }, minWidth: 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                    CRD · CHG Leave
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Central Retail Digital
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ flexGrow: 1 }} />

              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.to;
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    size="small"
                    color={active ? 'primary' : 'inherit'}
                    variant={active ? 'contained' : 'text'}
                    startIcon={<Icon />}
                    sx={{ minHeight: 36, px: { xs: 1.5, sm: 2 }, whiteSpace: 'nowrap' }}
                  >
                    {item.label}
                  </Button>
                );
              })}

              <Tooltip title={mode === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}>
                <IconButton onClick={toggleMode} color="inherit" aria-label="สลับโหมด">
                  {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
                </IconButton>
              </Tooltip>
            </Toolbar>
          </AppBar>

          <Routes>
            <Route path="/" element={<Dashboard mode={mode} />} />
            <Route path="/addleave" element={<AddLeave />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Box>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
