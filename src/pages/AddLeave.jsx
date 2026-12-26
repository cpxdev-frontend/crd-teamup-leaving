import { Chip, Container, Stack, Typography } from "@mui/material";
import LeaveForm from "../components/LeaveForm";
import { BANGKOK_LABEL } from "../constants";

export default function AddLeave() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 } }}>
      <Stack spacing={1.5} sx={{ mb: 4 }}>
        <Typography
          variant="overline"
          sx={{
            color: "primary.main",
            fontWeight: 800,
            letterSpacing: "0.16em",
          }}
        >
          ONE TEAM · ONE LEAVE REQUEST
        </Typography>
        <Typography variant="h3" component="h1">
          CRD - CHG Leaving Form (To Teamup.com)
        </Typography>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ maxWidth: 680 }}
        >
          ระบบช่วยอำนวนความสะดวกและลดความยุ่งยากในการระบุการลางาน / WFH ต่างๆ
          โดยระบบจะเพิ่มข้อมูลใน{" "}
          <a
            href="https://teamup.com/ks6e1g389wa83u5u9i"
            target="_blank"
            rel="noreferrer"
          >
            Teamup
          </a>{" "}
          เหมือนกับช่องทางเดิม
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", pt: 1 }}
        >
          <Chip label={BANGKOK_LABEL} size="small" />
          <Chip label="ลาวันเดียว หรือหลายวัน พร้อมระบุเวลา" size="small" />
          <Chip label="ปักหมุดสถานที่ได้" size="small" />
        </Stack>
      </Stack>

      <LeaveForm />

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", textAlign: "center", mt: 3 }}
      >
        Designed to CRD · ข้อมูลวันเวลาทั้งหมดอ้างอิง Asia/Bangkok
      </Typography>
    </Container>
  );
}
