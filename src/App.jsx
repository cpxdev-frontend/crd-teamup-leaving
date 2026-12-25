import { useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  Chip,
  Container,
  CssBaseline,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { ThemeProvider } from '@mui/material/styles';
import LeaveForm from './components/LeaveForm';
import { BANGKOK_LABEL } from './constants';
import { buildTheme } from './theme';

function getInitialMode() {
  const saved = localStorage.getItem('crd-chg-leave-mode');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function App() {
  const [mode, setMode] = useState(getInitialMode);
  const theme = useMemo(() => buildTheme(mode), [mode]);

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
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'primary.main',
                  color: '#fff',
                }}
              >
                <EventAvailableIcon fontSize="small" />
              </Box>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                  CRD · CHG Leave
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Central Retail Digital
                </Typography>
              </Box>
              <Chip
                size="small"
                label="GMT+7"
                variant="outlined"
                sx={{ display: { xs: 'none', sm: 'flex' } }}
              />
              <Tooltip title={mode === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}>
                <IconButton onClick={toggleMode} color="inherit" aria-label="สลับโหมด">
                  {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
                </IconButton>
              </Tooltip>
            </Toolbar>
          </AppBar>

          <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 } }}>
            <Stack spacing={1.5} sx={{ mb: 4 }}>
              <Typography
                variant="overline"
                sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '0.16em' }}
              >
                ONE TEAM · ONE LEAVE REQUEST
              </Typography>
              <Typography variant="h3" component="h1">
                CRD - CHG Leaving Form (To Teamup.com)
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 680 }}>
                ระบบช่วยอำนวนความสะดวกและลดความยุ่งยากในการระบุการลางาน / WFH ต่างๆ โดยระบบจะเพิ่มข้อมูลใน https://teamup.com/ks6e1g389wa83u5u9i เหมือนกับช่องทางเดิม
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', pt: 1 }}>
                <Chip label={BANGKOK_LABEL} size="small" />
                <Chip label="ลาวันเดียว หรือหลายวัน พร้อมระบุเวลา" size="small" />
                <Chip label="ปักหมุดสถานที่ได้" size="small" />
              </Stack>
            </Stack>

            <LeaveForm />

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', textAlign: 'center', mt: 3 }}
            >
              Designed to CRD · ข้อมูลวันเวลาทั้งหมดอ้างอิง Asia/Bangkok
            </Typography>
          </Container>
        </Box>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
