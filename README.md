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

## ผู้ใช้และ Calendar sub ID

| ชื่อ | |
|---|---|
| AOOA, Art (K), Art (T), Best, Chubchib, Em, Jah, Juti, Kae, Love, Moo, Mook, Nack, Ning, Pik, Por, Praew, Sastra, Sin, Tee, Tor, Hor | รายชื่อผู้ลา |

| Calendar sub ID | ประเภทลา |
|---|---|
| 16055368 | ลาป่วย |
| 16055371 | ลาพักร้อน |
| 16055372 | Work From Home / ทำงานนอกสถานที่ |
| 16055367 | ลากิจ |

## เริ่มใช้งาน

```bash
cp .env.example .env
npm install
npm run dev
```

- หน้าเว็บ: http://localhost:5173
- API: http://localhost:3001
- Health check: http://localhost:3001/api/health

## Turnstile

ค่าเริ่มต้นใช้ Cloudflare test keys (ผ่านเสมอ) สำหรับพัฒนา

ก่อนใช้งานจริง ให้สร้าง widget ที่ [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) แล้วใส่ใน `.env`:

```env
VITE_TURNSTILE_SITE_KEY=your_site_key
TURNSTILE_SECRET_KEY=your_secret_key
```

## API

`POST https://cpxdevweb.azurewebsites.net/crd`

```json
{
  "user": "AOOA",
  "type": 16055367,
  "allDay": false,
  "startDate": "2026-12-25T09:00:00+07:00",
  "endDate": "2026-12-25T18:00:00+07:00",
  "location": null,
  "note": "ไปธุระ",
  "turnstileToken": "..."
}
```

- `allDay: true` → ส่ง `startDate`/`endDate` เป็นวันที่รูปแบบ `YYYY-MM-DD` (วันเดียวใช้วันที่เดียวกันทั้งคู่)
- `allDay: false` → ส่ง `startDate`/`endDate` เป็น datetime ที่ระบุ timezone `+07:00`
- `location` เฉพาะ WFH / ทำงานนอกสถานที่ เป็น `ชื่อสถานที่ + Google Maps link` ถ้าไม่มีข้อมูลส่ง `null`
- `note` เป็นรายละเอียดการลา ถ้าไม่มีส่ง `null`
- `type` เป็นตัวเลข (calendar sub ID) และมี `turnstileToken` สำหรับยืนยันกับ API

หาก API รับคนละโดเมนจากหน้าเว็บ ต้องเปิด CORS ให้ origin ของหน้าเว็บ

## หมายเหตุ

- ตอนนี้ฟอร์มส่งข้อมูลไปยัง API ที่กำหนดใน `VITE_LEAVE_API_URL` โดยตรง
- ค่าเริ่มต้นของ endpoint คือ `https://cpxdevweb.azurewebsites.net/crd`
