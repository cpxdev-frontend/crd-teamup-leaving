# crd-chg-leave

ฟอร์มแจ้งลา / Work From Home / ทำงานนอกสถานที่ — Vite + React JS + MUI + Express

## ความสามารถ

- ภาษาไทย + Dark / Light mode
- เลือกชื่อผู้ลาและประเภทการลา 4 ประเภท
- เลือกลายวัน (วันเดียว/หลายวัน) และติ๊กระบุเวลาเริ่ม–สิ้นสุดได้
- ลาป่วยตั้งแต่ 3 วันขึ้นไป แสดงคำเตือนเรื่องใบรับรองแพทย์
- ลาป่วยตั้งแต่ 15 วันทำการ, ลาพักร้อนตั้งแต่ 5 วันทำการ และลากิจตั้งแต่ 2 วันทำการ (ไม่รวมเสาร์–อาทิตย์) แสดงคำเตือนให้ตรวจสอบสิทธิ์ลาคงเหลือที่ CNEXT+
- ลากิจ: บังคับรายละเอียด
- WFH / ทำงานนอกสถานที่: บังคับชื่อสถานที่หรือพิกัดอย่างน้อย 1 อย่าง
- กรอกชื่อสถานที่ และ/หรือปักหมุดบน Leaflet + OpenStreetMap
- Cloudflare Turnstile กันบอท
- ฟรอนต์และ API ล็อก timezone เป็น `Asia/Bangkok` (GMT+7) ทั้งคู่ โดย DatePicker/TimePicker รับค่า timezone ไทยตรง และ API ส่งกลับ `submittedAt` เป็นเวลาไทย


## เริ่มใช้งาน

```bash
cp .env.example .env
npm install
npm run dev
```

- หน้าเว็บ: http://localhost:5173

- `allDay: true` → ส่ง `startDate`/`endDate` เป็นวันที่รูปแบบ `YYYY-MM-DD` (วันเดียวใช้วันที่เดียวกันทั้งคู่)
- `allDay: false` → ส่ง `startDate`/`endDate` เป็น datetime ที่ระบุ timezone `+07:00`
- `location` เฉพาะ WFH / ทำงานนอกสถานที่ เป็น `ชื่อสถานที่ + Google Maps link` ถ้าไม่มีข้อมูลส่ง `null`
- `note` เป็นรายละเอียดการลา ถ้าไม่มีส่ง `null`
- `type` เป็นตัวเลข (calendar sub ID) และมี `turnstileToken` สำหรับยืนยันกับ API

