import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import { Turnstile } from "@marsidev/react-turnstile";
import LocationSearchField from "./LocationSearchField";
import UserSearchField from "./UserSearchField";
import MapPicker from "./MapPicker";
import {
  LEAVE_TYPES,
  USERS,
  WORK_LOCATION,
  WORK_LOCATION_RADIUS_M,
  WORK_LOCATION_WARNING,
} from "../constants";
import { combineBkk, formatThaiDate, nowBkk } from "../utils/datetime";
import { isWithinRadius } from "../utils/geo";
import { reverseGeocode } from "../utils/photon";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const API_URL =
  import.meta.env.VITE_LEAVE_API_URL ||
  "https://cpxdevweb.azurewebsites.net/crd/create";
const MEDICAL_CERTIFICATE_MESSAGE =
  "จำเป็นต้องขอใบรับรองแพทย์ก่อนกลับเข้าทำงาน";
const LEAVE_BALANCE_WARNINGS = {
  sick: {
    minDays: 15,
    message: "กรุณาตรวจสอบสิทธิ์ลาป่วยคงเหลือที่ CNEXT+",
  },
  vacation: {
    minDays: 5,
    message: "กรุณาตรวจสอบสิทธิ์ลาพักร้อนคงเหลือที่ CNEXT+",
  },
  personal: {
    minDays: 2,
    message: "กรุณาตรวจสอบสิทธิ์ลาพักร้อนคงเหลือที่ CNEXT+",
  },
};

const initialValues = () => ({
  user: "",
  typeId: "",
  date: nowBkk(),
  endDate: null,
  dayType: "single",
  hasTime: false,
  startTime: nowBkk().hour(9).minute(0).second(0),
  endTime: nowBkk().hour(18).minute(0).second(0),
  reason: "",
  locationName: "",
  coordinates: null,
});

function SectionTitle({ index, title, subtitle, required = false }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
      <Box
        sx={{
          width: 28,
          height: 28,
          flex: "0 0 auto",
          borderRadius: "50%",
          bgcolor: "primary.main",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          fontSize: 13,
          fontWeight: 800,
        }}
      >
        {index}
      </Box>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
          {required && (
            <Typography component="span" color="error.main">
              {" "}
              *
            </Typography>
          )}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

function toDateString(value) {
  return value?.isValid() ? value.format("YYYY-MM-DD") : "";
}

function isWeekend(value) {
  const day = value.day();
  return day === 0 || day === 6;
}

function countWorkingDays(start, end) {
  let count = 0;
  let current = start.startOf("day");
  const last = end.startOf("day");
  while (!current.isAfter(last, "day")) {
    if (!isWeekend(current)) count += 1;
    current = current.add(1, "day");
  }
  return count;
}

function toTimeString(value) {
  return value?.isValid() ? value.format("HH:mm") : "";
}

function toDateTimeString(date, time) {
  const value = combineBkk(toDateString(date), toTimeString(time));
  return value.isValid() ? value.format("YYYY-MM-DDTHH:mm:ssZ") : null;
}

function toLocation(type, locationName, coordinates) {
  if (type?.key !== "wfh") return null;

  const name = locationName.trim();
  const mapUrl = coordinates
    ? `https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`
    : name
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`
      : "";

  return [name, mapUrl].filter(Boolean).join(" ") || null;
}

function SummaryRow({ label, value }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "132px 1fr" },
        gap: { xs: 0.25, sm: 2 },
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body1"
        sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {value || "-"}
      </Typography>
    </Box>
  );
}

export default function LeaveForm() {
  const [values, setValues] = useState(initialValues);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [datePicked, setDatePicked] = useState(false);
  const [result, setResult] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const turnstileRef = useRef(null);
  const reverseAbortRef = useRef(null);

  const selectedType = LEAVE_TYPES.find((type) => type.id === values.typeId);

  const setField = (field, fieldValue) => {
    setValues((current) => ({ ...current, [field]: fieldValue }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError("");
    setResult(null);
  };

  const handleLocationTextChange = ({ locationName, coordinates }) => {
    reverseAbortRef.current?.abort();
    setValues((current) => ({
      ...current,
      locationName,
      coordinates: coordinates ?? null,
    }));
    setErrors((current) => ({ ...current, location: undefined }));
    setSubmitError("");
    setResult(null);
  };

  const handleMapChange = async (coordinates) => {
    reverseAbortRef.current?.abort();
    setField("coordinates", coordinates);
    setErrors((current) => ({ ...current, location: undefined }));
    if (!coordinates) return;

    const controller = new AbortController();
    reverseAbortRef.current = controller;

    try {
      const name = await reverseGeocode(coordinates, controller.signal);
      if (controller.signal.aborted) return;
      if (name) {
        setValues((current) => ({ ...current, locationName: name }));
      }
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  };

  const handleDayTypeChange = (dayType) => {
    setValues((current) => ({
      ...current,
      dayType,
      endDate: dayType === "multi" ? null : current.endDate,
    }));
    setErrors((current) => ({ ...current, endDate: undefined }));
    setSubmitError("");
    setResult(null);
  };

  const handleStartDateChange = (value) => {
    setValues((current) => {
      const endStillValid =
        current.endDate?.isValid() &&
        value?.isValid() &&
        current.endDate.isAfter(value, "day");
      return {
        ...current,
        date: value,
        endDate: endStillValid ? current.endDate : null,
      };
    });
    setErrors((current) => ({
      ...current,
      date: undefined,
      endDate: undefined,
    }));
    setSubmitError("");
    setResult(null);
  };

  const validate = () => {
    const next = {};

    if (!values.user) next.user = "กรุณาเลือกชื่อผู้ลา";
    if (!values.typeId) next.typeId = "กรุณาเลือกประเภทการลา";
    if (!values.date?.isValid()) next.date = "กรุณาเลือกวันที่ลา";

    const isMultiDay = values.dayType === "multi";

    if (values.date?.isValid() && isWeekend(values.date)) {
      next.date = isMultiDay
        ? "วันที่เริ่มลาห้ามเป็นวันเสาร์–อาทิตย์"
        : "วันที่ลาห้ามเป็นวันเสาร์–อาทิตย์";
    }

    if (isMultiDay) {
      if (!values.endDate?.isValid()) {
        next.endDate = "กรุณาเลือกวันสิ้นสุด";
      }
      if (values.endDate?.isValid() && isWeekend(values.endDate)) {
        next.endDate = "วันที่สิ้นสุดห้ามเป็นวันเสาร์–อาทิตย์";
      }
      if (
        values.date?.isValid() &&
        values.endDate?.isValid() &&
        !values.endDate.isAfter(values.date, "day")
      ) {
        next.endDate = "ระบุวันที่สิ้นสุดให้ถูกต้อง";
      }
    }

    if (values.hasTime) {
      if (!values.startTime?.isValid()) {
        next.startTime = "กรุณาระบุเวลาเริ่ม";
      }
      if (!values.endTime?.isValid()) {
        next.endTime = "กรุณาระบุเวลาสิ้นสุด";
      }
      if (
        values.date?.isValid() &&
        (!isMultiDay || values.endDate?.isValid()) &&
        values.startTime?.isValid() &&
        values.endTime?.isValid()
      ) {
        const start = combineBkk(
          toDateString(values.date),
          toTimeString(values.startTime),
        );
        const end = combineBkk(
          toDateString(isMultiDay ? values.endDate : values.date),
          toTimeString(values.endTime),
        );
        if (end.isBefore(start)) {
          next.endTime = isMultiDay
            ? "วันเวลาสิ้นสุดต้องไม่ก่อนวันเวลาเริ่ม"
            : "เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่ม";
        }
      }
    }

    if (selectedType?.requireReason && !values.reason.trim()) {
      next.reason = `${selectedType.label}ต้องระบุรายละเอียด`;
    }

    if (
      selectedType?.requireLocation &&
      !values.locationName.trim() &&
      !values.coordinates
    ) {
      next.location =
        "WFH / ทำงานนอกสถานที่ ต้องกรอกชื่อสถานที่หรือปักหมุดบนแผนที่";
    }

    if (!turnstileToken) next.turnstile = "กรุณายืนยันว่าไม่ใช่บอท";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");
    setResult(null);
    setConfirmOpen(false);

    const isMultiDay = values.dayType === "multi";
    const allDay = !values.hasTime;
    const note = values.reason.trim();
    const payload = {
      user: values.user,
      type: Number(values.typeId),
      allDay,
      startDate: allDay
        ? toDateString(values.date)
        : toDateTimeString(values.date, values.startTime),
      endDate: allDay
        ? toDateString(isMultiDay ? values.endDate : values.date)
        : toDateTimeString(
            isMultiDay ? values.endDate : values.date,
            values.endTime,
          ),
      location: toLocation(
        selectedType,
        values.locationName,
        values.coordinates,
      ),
      note: note || null,
      token: turnstileToken,
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.errors) setErrors(data.errors);
        throw new Error(data.message || "ส่งข้อมูลไม่สำเร็จ");
      }

      setValues(initialValues());
      setErrors({});
      setResult(data);
    } catch (error) {
      setSubmitError(error.message || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSubmitting(false);
      turnstileRef.current?.reset();
      setTurnstileToken("");
    }
  };

  const handleReset = () => {
    setValues(initialValues());
    setErrors({});
    setTurnstileToken("");
    setResult(null);
    setSubmitError("");
    setConfirmOpen(false);
    turnstileRef.current?.reset();
  };

  const isMultiDay = values.dayType === "multi";
  const leaveDays =
    isMultiDay && values.date?.isValid() && values.endDate?.isValid()
      ? countWorkingDays(values.date, values.endDate)
      : 1;
  const showMedicalCertificateWarning =
    selectedType?.key === "sick" && leaveDays >= 3;
  const leaveBalanceWarning = LEAVE_BALANCE_WARNINGS[selectedType?.key];
  const showLeaveBalanceWarning =
    leaveBalanceWarning && leaveDays >= leaveBalanceWarning.minDays;
  const summaryDate =
    isMultiDay && values.endDate?.isValid()
      ? `${formatThaiDate(values.date)} - ${formatThaiDate(values.endDate)}`
      : formatThaiDate(values.date);
  const summaryTime = values.hasTime
    ? `${toTimeString(values.startTime)} - ${toTimeString(values.endTime)} น.`
    : "เต็มวัน";
  const summaryLocation = values.locationName.trim();
  const showWorkLocationWarning =
    selectedType?.key === "wfh" &&
    isWithinRadius(values.coordinates, WORK_LOCATION, WORK_LOCATION_RADIUS_M);
  const notification = submitError
    ? { severity: "error", message: submitError }
    : result
      ? {
          severity: "success",
          message: `ส่งคำขอลาเรียบร้อย${result.reference ? ` · เลขอ้างอิง ${result.reference}` : ""}`,
        }
      : null;
  const closeNotification = () => {
    setSubmitError("");
    setResult(null);
  };

  return (
    <>
      <Paper
        component="form"
        onSubmit={handleSubmit}
        autoComplete="off"
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 4.5 },
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 4,
        }}
      >
        <Stack spacing={4}>
          <Stack spacing={2}>
            <SectionTitle
              index="01"
              title="ระบุชื่อคนที่ลา และประเภทการลา"
              subtitle=""
              required
            />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 2,
              }}
            >
              <UserSearchField
                value={values.user}
                options={USERS}
                onChange={(user) => setField("user", user)}
                error={errors.user}
                helperText="พิมพ์เพื่อค้นหา หรือเลือกจากรายชื่อ"
              />

              <FormControl error={Boolean(errors.typeId)} fullWidth>
                <InputLabel id="type-label">ประเภทการลา</InputLabel>
                <Select
                  labelId="type-label"
                  label="ประเภทการลา"
                  value={values.typeId}
                  onChange={(event) => setField("typeId", event.target.value)}
                >
                  {LEAVE_TYPES.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.label}
                    </MenuItem>
                  ))}
                </Select>
                {errors.typeId && (
                  <FormHelperText>{errors.typeId}</FormHelperText>
                )}
              </FormControl>
            </Box>
          </Stack>

          <Divider />

          <Stack spacing={2}>
            <SectionTitle
              index="02"
              title="ระบุวันที่จะลา"
              subtitle="เลือกวันเดียวหรือหลายวัน และระบุเวลาได้ตามต้องการ (กรณีหากไม่ได้ระบุเวลาจะถือว่าเป็นการลาทั้งวัน)"
              required
            />

            <FormControl>
              <RadioGroup
                row
                value={values.dayType}
                onChange={(event) => handleDayTypeChange(event.target.value)}
              >
                <FormControlLabel
                  value="multi"
                  control={<Radio />}
                  label="หลายวัน"
                />
                <FormControlLabel
                  value="single"
                  control={<Radio />}
                  label="วันเดียว"
                />
              </RadioGroup>
            </FormControl>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: isMultiDay ? "1fr 1fr" : "1fr",
                },
                gap: 2,
              }}
            >
              <DatePicker
                label={isMultiDay ? "วันที่เริ่มลา" : "วันที่ลา"}
                value={values.date}
                onChange={handleStartDateChange}
                timezone="Asia/Bangkok"
                format="DD/MM/YYYY"
                shouldDisableDate={isWeekend}
                slotProps={{
                  textField: {
                    fullWidth: true,
                    error: Boolean(errors.date),
                    helperText: errors.date,
                  },
                }}
              />

              {isMultiDay && (
                <DatePicker
                  label="วันสิ้นสุด"
                  value={values.endDate}
                  onChange={(value) => setField("endDate", value)}
                  timezone="Asia/Bangkok"
                  format="DD/MM/YYYY"
                  minDate={
                    values.date?.isValid()
                      ? values.date.add(1, "day")
                      : undefined
                  }
                  shouldDisableDate={isWeekend}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: Boolean(errors.endDate),
                      helperText: errors.endDate,
                    },
                  }}
                />
              )}
            </Box>

            {showMedicalCertificateWarning && (
              <Alert severity="warning">{MEDICAL_CERTIFICATE_MESSAGE}</Alert>
            )}

            {showLeaveBalanceWarning && (
              <Alert severity="warning">{leaveBalanceWarning.message}</Alert>
            )}

            <FormControlLabel
              control={
                <Checkbox
                  checked={values.hasTime}
                  onChange={(event) =>
                    setField("hasTime", event.target.checked)
                  }
                />
              }
              label="ระบุเวลา"
            />

            {values.hasTime && (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 2,
                }}
              >
                <TimePicker
                  label="เวลาเริ่ม"
                  value={values.startTime}
                  onChange={(value) => setField("startTime", value)}
                  timezone="Asia/Bangkok"
                  ampm={false}
                  format="HH:mm"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: Boolean(errors.startTime),
                      helperText: errors.startTime,
                    },
                  }}
                />
                <TimePicker
                  label="เวลาสิ้นสุด"
                  value={values.endTime}
                  onChange={(value) => setField("endTime", value)}
                  timezone="Asia/Bangkok"
                  ampm={false}
                  format="HH:mm"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: Boolean(errors.endTime),
                      helperText: errors.endTime,
                    },
                  }}
                />
              </Box>
            )}
          </Stack>

          <Divider />

          <Stack spacing={2}>
            <SectionTitle
              index="03"
              title="รายละเอียด"
              subtitle={
                selectedType?.requireReason
                  ? `กรุณาระบุรายละเอียดเพิ่มเติม`
                  : "ไม่บังคับสำหรับประเภทการลานี้"
              }
              required={selectedType?.requireReason}
            />
            <TextField
              label="รายละเอียด"
              value={values.reason}
              onChange={(event) => setField("reason", event.target.value)}
              multiline
              minRows={3}
              fullWidth
              required={selectedType?.requireReason}
              autoComplete="off"
              error={Boolean(errors.reason)}
              helperText={errors.reason || "อธิบายเหตุผลการลาโดยย่อ"}
              slotProps={{
                htmlInput: {
                  autoComplete: "off",
                  autoCorrect: "off",
                  autoCapitalize: "off",
                  spellCheck: false,
                },
              }}
              placeholder={
                selectedType?.key === "sick"
                  ? "เช่น มีอาการไข้ ต้องพักรักษาตัว"
                  : "เช่น ไปธุระที่หน่วยงานราชการ"
              }
            />
          </Stack>

          {selectedType?.key === "wfh" && (
            <>
              <Divider />

              <Stack spacing={2}>
                <SectionTitle
                  index="04"
                  title="สถานที่"
                  subtitle="WFH / ทำงานนอกสถานที่ ต้องกรอกชื่อสถานที่หรือปักหมุดอย่างน้อย 1 อย่าง"
                  required
                />
                <LocationSearchField
                  value={values.locationName}
                  onChange={handleLocationTextChange}
                  error={errors.location}
                  helperText={
                    errors.location ||
                    "เช่น บ้าน, co-working space หรือชื่อบริษัทลูกค้า"
                  }
                />
                <MapPicker
                  value={values.coordinates}
                  onChange={handleMapChange}
                />
                {showWorkLocationWarning && (
                  <Alert severity="warning">{WORK_LOCATION_WARNING}</Alert>
                )}
              </Stack>

              <Divider />
            </>
          )}

          <Stack spacing={2}>
            <SectionTitle
              index={selectedType?.key === "wfh" ? "05" : "04"}
              title="ตรวจสอบและยืนยัน"
              subtitle="ตรวจสอบข้อมูลก่อนยืนยันการบันทึก"
              required
            />

            <Turnstile
              ref={turnstileRef}
              siteKey={SITE_KEY}
              onSuccess={setTurnstileToken}
              onExpire={() => setTurnstileToken("")}
              onError={() => setTurnstileToken("")}
              options={{ theme: "auto", language: "th" }}
            />
            {errors.turnstile && (
              <Typography variant="body2" color="error">
                {errors.turnstile}
              </Typography>
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting}
                startIcon={
                  submitting ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <SendIcon />
                  )
                }
                sx={{ flex: 1 }}
              >
                {submitting ? "กำลังส่ง…" : "ตรวจสอบแบบฟอร์ม"}
              </Button>
              <Button
                type="button"
                variant="outlined"
                color="inherit"
                size="large"
                startIcon={<RestartAltIcon />}
                onClick={handleReset}
                disabled={submitting}
              >
                ล้างฟอร์ม
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>

      <Dialog
        open={confirmOpen}
        onClose={submitting ? undefined : () => setConfirmOpen(false)}
        fullWidth
        maxWidth="sm"
        aria-labelledby="leave-summary-title"
      >
        <DialogTitle id="leave-summary-title" sx={{ fontWeight: 800 }}>
          ตรวจสอบข้อมูลก่อนบันทึก
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.75} sx={{ py: 0.5 }}>
            <SummaryRow label="ชื่อผู้ลา" value={values.user} />
            <SummaryRow label="ประเภทการลา" value={selectedType?.label} />
            <SummaryRow
              label="วันที่ลา"
              value={`${summaryDate} (${leaveDays} วัน)`}
            />
            <SummaryRow label="เวลา" value={summaryTime} />
            <SummaryRow
              label="รายละเอียด"
              value={values.reason.trim() || "ไม่ได้ระบุ"}
            />
            {selectedType?.key === "wfh" && (
              <SummaryRow label="สถานที่" value={summaryLocation} />
            )}
          </Stack>
          <Typography sx={{ mt: 2, color: "red" }}>
            หากต้องการแก้ไขหรือลบรายการลาหลังจากดำเนินการบันทึกแล้ว
            ให้เข้าไปที่{" "}
            <a
              href="https://teamup.com/ks6e1g389wa83u5u9i"
              target="_blank"
              rel="noreferrer"
            >
              Teamup
            </a>&nbsp;
            เพื่อดำเนินการต่อ
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button
            type="button"
            color="inherit"
            onClick={() => setConfirmOpen(false)}
            disabled={submitting}
          >
            กลับไปแก้ไข
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={handleConfirmSubmit}
            disabled={submitting}
            startIcon={
              submitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <SendIcon />
              )
            }
          >
            {submitting ? "กำลังส่ง…" : "บันทึกข้อมูล"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(notification)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        autoHideDuration={notification?.severity === "success" ? 5000 : null}
        onClose={(event, reason) => {
          if (reason === "clickaway") return;
          closeNotification();
        }}
        sx={{
          top: {
            xs: "calc(env(safe-area-inset-top, 0px) + 12px)",
            sm: "calc(env(safe-area-inset-top, 0px) + 16px)",
          },
          left: { xs: 12, sm: "50%" },
          right: { xs: 12, sm: "auto" },
          transform: { xs: "none", sm: "translateX(-50%)" },
        }}
      >
        {notification && (
          <Alert
            severity={notification.severity}
            onClose={closeNotification}
            sx={{
              width: { xs: "100%", sm: "auto" },
              maxWidth: "min(560px, calc(100vw - 24px))",
              alignItems: "center",
              borderRadius: 3,
              boxShadow: 8,
            }}
          >
            {notification.message}
          </Alert>
        )}
      </Snackbar>
    </>
  );
}
