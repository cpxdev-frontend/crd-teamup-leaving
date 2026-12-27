import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import DateRangeIcon from "@mui/icons-material/DateRange";
import HomeWorkIcon from "@mui/icons-material/HomeWork";
import RefreshIcon from "@mui/icons-material/Refresh";
import LogoutIcon from "@mui/icons-material/Logout";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { LEAVE_TYPES } from "../constants";
import { buildLeaveStats } from "../utils/leaveStats";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
);

const LIST_API_URL =
  import.meta.env.VITE_LEAVE_LIST_API_URL ||
  "https://cpxdevweb.azurewebsites.net/crd/list";

const MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

const TYPE_COLORS = {
  sick: "#3b82f6",
  vacation: "#f5b942",
  personal: "#a855f7",
};

const WFH_COLOR = "#22c55e";

const CHART_ANIMATION = {
  duration: 900,
  easing: "easeOutQuart",
  delay: (context) => (context.datasetIndex ?? 0) * 120,
};

// สถิติการลานับเฉพาะการลา (ไม่รวม WFH) ส่วน WFH แสดงแยกในส่วนของตัวเอง
const LEAVE_SERIES = LEAVE_TYPES.filter((type) => type.key !== "wfh").map(
  (type) => ({
    key: type.key,
    label: type.label,
    color: TYPE_COLORS[type.key] ?? "#94a3b8",
  }),
);

function formatCount(value) {
  const count = Math.round(Number(value) || 0);
  return count.toLocaleString("th-TH");
}

function SlotNumber({ value, delay = 0 }) {
  const text = String(value ?? "");
  return (
    <Box
      component="span"
      role="img"
      aria-label={text}
      sx={{
        display: "inline-flex",
        alignItems: "baseline",
        verticalAlign: "baseline",
        fontVariantNumeric: "tabular-nums",
        "@keyframes slotReel": {
          from: { transform: "translateY(0)" },
          to: { transform: "translateY(var(--slot-end))" },
        },
      }}
    >
      {Array.from(text).map((char, charIndex) => {
        if (!/\d/.test(char)) {
          return (
            <Box
              component="span"
              key={`${charIndex}-${char}`}
              aria-hidden="true"
              sx={{ display: "inline-block" }}
            >
              {char}
            </Box>
          );
        }

        const strip = Array.from(
          { length: 21 + Number(char) },
          (_, index) => index % 10,
        );
        const endStep = strip.length - 1;

        return (
          <Box
            key={`${charIndex}-${char}`}
            component="span"
            aria-hidden="true"
            sx={{
              display: "inline-block",
              height: "1em",
              lineHeight: 1,
              overflow: "hidden",
              verticalAlign: "baseline",
            }}
          >
            <Box
              component="span"
              style={{ "--slot-end": `-${endStep}em` }}
              sx={{
                display: "block",
                animation: `slotReel 1100ms cubic-bezier(0.22, 1, 0.36, 1) ${delay + charIndex * 90}ms both`,
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                  transform: "translateY(var(--slot-end))",
                },
              }}
            >
              {strip.map((digit, index) => (
                <Box
                  key={index}
                  component="span"
                  sx={{ display: "block", height: "1em", lineHeight: 1 }}
                >
                  {digit}
                </Box>
              ))}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export default function Dashboard({ mode }) {
  const dark = mode === "dark";
  const textColor = dark ? "#9aa4b2" : "#5b6472";
  const gridColor = dark ? "rgba(255,255,255,0.08)" : "rgba(17,24,39,0.08)";
  const paperColor = dark ? "#101623" : "#ffffff";

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(LIST_API_URL, {
          signal: controller.signal,
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok || json.status !== true || !Array.isArray(json.data)) {
          throw new Error(
            json.message || `โหลดข้อมูลไม่สำเร็จ (${response.status})`,
          );
        }
        setPayload(json);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setPayload(null);
        setError(err?.message || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [reloadKey]);

  const stats = useMemo(
    () =>
      payload ? buildLeaveStats(payload.data, { year: payload.year }) : null,
    [payload],
  );

  const topPeople = useMemo(() => stats?.people.slice(0, 10) ?? [], [stats]);

  const kpis = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "พบข้อมูลการลาในวันนี้",
        value: formatCount(stats.kpis.todayLeaveCount),
        unit: "รายการ",
        icon: EventBusyIcon,
        color: TYPE_COLORS.sick,
      },
      {
        label: "ลาเดือนนี้",
        value: formatCount(stats.kpis.monthLeaveCount),
        unit: "ครั้ง",
        icon: CalendarMonthIcon,
        color: TYPE_COLORS.vacation,
      },
      {
        label: "ลาปีนี้",
        value: formatCount(stats.kpis.yearLeaveCount),
        unit: "ครั้ง",
        icon: DateRangeIcon,
        color: TYPE_COLORS.personal,
      },
    ];
  }, [stats]);

  const legendLabels = useMemo(
    () => ({ color: textColor, usePointStyle: true, boxWidth: 8, padding: 16 }),
    [textColor],
  );

  const lineData = useMemo(() => {
    if (!stats) return null;
    return {
      labels: MONTHS,
      datasets: LEAVE_SERIES.map((series) => ({
        label: series.label,
        data: stats.monthly[series.key] ?? [],
        borderColor: series.color,
        backgroundColor: series.color,
        pointBackgroundColor: series.color,
        pointBorderColor: paperColor,
        pointBorderWidth: 1.5,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2.5,
        tension: 0.35,
        fill: false,
      })),
    };
  }, [stats, paperColor]);

  const lineOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "bottom", labels: legendLabels },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ` ${ctx.dataset.label}: ${formatCount(ctx.parsed.y)} ครั้ง`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: textColor },
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          border: { display: false },
          ticks: { color: textColor, precision: 0 },
        },
      },
    }),
    [textColor, gridColor, legendLabels],
  );

  const doughnutData = useMemo(() => {
    if (!stats) return null;
    return {
      labels: LEAVE_SERIES.map((series) => series.label),
      datasets: [
        {
          data: LEAVE_SERIES.map((series) => stats.totals[series.key] ?? 0),
          backgroundColor: LEAVE_SERIES.map((series) => series.color),
          borderColor: paperColor,
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  }, [stats, paperColor]);

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 1100,
        easing: "easeOutQuart",
        animateRotate: true,
        animateScale: true,
      },
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { ...legendLabels, padding: 14 },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatCount(ctx.parsed)} ครั้ง`,
          },
        },
      },
    }),
    [legendLabels],
  );

  const personData = useMemo(
    () => ({
      labels: topPeople.map((person) => person.name),
      datasets: LEAVE_SERIES.map((series) => ({
        label: series.label,
        data: topPeople.map((person) => person.byType[series.key] ?? 0), // จำนวนครั้ง ไม่ใช้วัน
        backgroundColor: series.color,
        borderRadius: 6,
        maxBarThickness: 24,
      })),
    }),
    [topPeople],
  );

  const personOptions = useMemo(
    () => ({
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: { position: "bottom", labels: legendLabels },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ` ${ctx.dataset.label}: ${formatCount(ctx.parsed.x)} ครั้ง`,
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          grid: { color: gridColor },
          border: { display: false },
          ticks: { color: textColor, precision: 0 },
        },
        y: {
          stacked: true,
          grid: { display: false },
          border: { display: false },
          ticks: { color: textColor, autoSkip: false },
        },
      },
    }),
    [textColor, gridColor, legendLabels],
  );

  const wfhBarData = useMemo(() => {
    if (!stats) return null;
    return {
      labels: MONTHS,
      datasets: [
        {
          label: "WFH",
          data: stats.wfh.monthly,
          backgroundColor: WFH_COLOR,
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    };
  }, [stats]);

  const wfhBarOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` WFH: ${formatCount(ctx.parsed.y)} ครั้ง`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: textColor },
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          border: { display: false },
          ticks: { color: textColor, precision: 0 },
        },
      },
    }),
    [textColor, gridColor],
  );

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
      <Stack spacing={1.5} sx={{ mb: 4 }}>
        <Typography
          variant="overline"
          sx={{
            color: "primary.main",
            fontWeight: 800,
            letterSpacing: "0.16em",
          }}
        >
          LEAVE ANALYTICS
        </Typography>
        <Typography variant="h3" component="h1">
          ภาพรวมการลา
        </Typography>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ maxWidth: 680 }}
        >
          สรุปสถิติการลาและ WFH งานของทีม
          {stats ? `ในปี ${stats.year}` : ""} จากข้อมูล{" "}
          <a
            href="https://teamup.com/ks6e1g389wa83u5u9i"
            target="_blank"
            rel="noreferrer"
          >
            Teamup
          </a>{" "}
          ล่าสุด
        </Typography>
      </Stack>

      {loading ? (
        <Paper
          variant="outlined"
          sx={{ py: 10, display: "grid", placeItems: "center" }}
        >
          <Stack spacing={2} alignItems="center">
            <CircularProgress size={32} />
            <Typography color="text.secondary">
              กำลังโหลดข้อมูลการลา...
            </Typography>
          </Stack>
        </Paper>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              ลองใหม่
            </Button>
          }
        >
          {error}
        </Alert>
      ) : stats && (stats.totalCount > 0 || stats.wfh.yearCount > 0) ? (
        <Stack spacing={2.5}>
          {stats.totalCount > 0 ? (
            <>
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{ mb: 2 }}
              >
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    flexShrink: 0,
                    borderRadius: 2,
                    display: "grid",
                    placeItems: "center",
                    color: WFH_COLOR,
                    bgcolor: `${WFH_COLOR}1f`,
                  }}
                >
                  <LogoutIcon fontSize="small" />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    การลาประเภทต่างๆ
                  </Typography>
                </Box>
              </Stack>
              <Box
                sx={{
                  display: "grid",
                  gap: 2,
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                }}
              >
                {kpis.map((kpi, index) => {
                  const Icon = kpi.icon;
                  return (
                    <Paper
                      key={kpi.label}
                      variant="outlined"
                      sx={{ p: 2.5, minWidth: 0 }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            flexShrink: 0,
                            borderRadius: 2,
                            display: "grid",
                            placeItems: "center",
                            color: kpi.color,
                            bgcolor: `${kpi.color}1f`,
                          }}
                        >
                          <Icon fontSize="small" />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="caption" color="text.secondary">
                            {kpi.label}
                          </Typography>
                          <Typography variant="h5" sx={{ lineHeight: 1.2 }}>
                            <SlotNumber value={kpi.value} delay={index * 120} />{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                            >
                              {kpi.unit}
                            </Typography>
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  );
                })}
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gap: 2.5,
                  gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
                }}
              >
                <Paper
                  variant="outlined"
                  sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    สถิติในการลาแต่ละเดือน (ครั้ง)
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    หน่วย: จำนวนครั้ง (1 รายการ = 1 ครั้ง) · แยกตามประเภทการลา
                    (ไม่รวม WFH)
                  </Typography>
                  <Box sx={{ position: "relative", height: 340, mt: 2 }}>
                    <Line data={lineData} options={lineOptions} />
                  </Box>
                </Paper>

                <Paper
                  variant="outlined"
                  sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    สัดส่วนประเภทการลา
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    รวมทั้งปี {formatCount(stats.totalCount)} ครั้ง
                  </Typography>
                  <Box sx={{ position: "relative", height: 340, mt: 2 }}>
                    <Doughnut data={doughnutData} options={doughnutOptions} />
                  </Box>
                </Paper>
              </Box>
            </>
          ) : (
            <Alert severity="info">ยังไม่มีข้อมูลการลาในระบบ</Alert>
          )}

          <Box sx={{ pt: 1 }}>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  color: WFH_COLOR,
                  bgcolor: `${WFH_COLOR}1f`,
                }}
              >
                <HomeWorkIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  WFH (ทำงานนอกสถานที่)
                </Typography>
              </Box>
            </Stack>

            {stats.wfh.yearCount > 0 ? (
              <Stack spacing={2}>
                <Box
                  sx={{
                    display: "grid",
                    gap: 2,
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  }}
                >
                  {[
                    { label: "WFH เดือนนี้", value: stats.wfh.monthCount },
                    { label: "WFH ปีนี้", value: stats.wfh.yearCount },
                  ].map((item, index) => (
                    <Paper
                      key={item.label}
                      variant="outlined"
                      sx={{ p: 2.5, minWidth: 0 }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            flexShrink: 0,
                            borderRadius: 2,
                            display: "grid",
                            placeItems: "center",
                            color: WFH_COLOR,
                            bgcolor: `${WFH_COLOR}1f`,
                          }}
                        >
                          <HomeWorkIcon fontSize="small" />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="caption" color="text.secondary">
                            {item.label}
                          </Typography>
                          <Typography variant="h5" sx={{ lineHeight: 1.2 }}>
                            <SlotNumber
                              value={formatCount(item.value)}
                              delay={index * 120}
                            />{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                            >
                              ครั้ง
                            </Typography>
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  ))}
                </Box>

                <Paper
                  variant="outlined"
                  sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    สถิติการ WFH แยกตามช่วงเดือน
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    หน่วย: จำนวนครั้ง (1 รายการ = 1 ครั้ง)
                  </Typography>
                  <Box sx={{ position: "relative", height: 300, mt: 2 }}>
                    <Bar data={wfhBarData} options={wfhBarOptions} />
                  </Box>
                </Paper>
              </Stack>
            ) : (
              <Alert severity="info" variant="outlined">
                ยังไม่มีข้อมูล WFH ในปีนี้
              </Alert>
            )}
          </Box>

          {/* <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              จำนวนครั้งที่ลารายคน (Top 10)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ชื่อผู้ลาอ้างอิงจาก remote_id (readonly) เท่านั้น · หน่วย: จำนวนครั้งที่ลา (ไม่รวม WFH)
            </Typography>
            {topPeople.length > 0 ? (
              <Box sx={{ position: 'relative', height: 400, mt: 2 }}>
                <Bar data={personData} options={personOptions} />
              </Box>
            ) : (
              <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
                ยังไม่มีรายการลาที่มี remote_id ในปีนี้ — รายการเก่าที่สร้างก่อนหน้านี้มีแต่ title
                (ซึ่งแก้ไขได้) จึงไม่นำมานับในกราฟรายคน
              </Alert>
            )}
          </Paper> */}

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", textAlign: "center", pt: 0.5 }}
          >
            Designed to CRD · ข้อมูลจาก{" "}
            <a
              href="https://teamup.com/ks6e1g389wa83u5u9i"
              target="_blank"
              rel="noreferrer"
            >
              Teamup
            </a>{" "}
            ปี {stats.year} · อ้างอิงเวลา Asia/Bangkok
          </Typography>
        </Stack>
      ) : (
        <Alert severity="info">ยังไม่มีข้อมูลการลาในระบบ</Alert>
      )}
    </Container>
  );
}
