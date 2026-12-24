export const USERS = [
  'AOOA',
  'Art (K)',
  'Art (T)',
  'Best',
  'Chubchib',
  'Em',
  'Jah',
  'Juti',
  'Kae',
  'Love',
  'Moo',
  'Mook',
  'Nack',
  'Ning',
  'Pik',
  'Por',
  'Praew',
  'Sastra',
  'Sin',
  'Tee',
  'Tor',
  'Hor',
];

export const LEAVE_TYPES = [
  {
    id: '16055368',
    key: 'sick',
    label: 'ลาป่วย',
    requireReason: false,
    requireLocation: false,
  },
  {
    id: '16055371',
    key: 'vacation',
    label: 'ลาพักร้อน',
    requireReason: false,
    requireLocation: false,
  },
  {
    id: '16055372',
    key: 'wfh',
    label: 'Work From Home / ทำงานนอกสถานที่',
    requireReason: false,
    requireLocation: true,
  },
  {
    id: '16055367',
    key: 'personal',
    label: 'ลากิจ',
    requireReason: true,
    requireLocation: false,
  },
];

export const BANGKOK_LABEL = 'เวลาประเทศไทย (Asia/Bangkok, GMT+7)';

export const WORK_LOCATION = { lat: 13.7227691, lng: 100.5201278 };
export const WORK_LOCATION_RADIUS_M = 100;
export const WORK_LOCATION_WARNING = 'สถานที่ที่คุณเลือกอยู่ใกล้ที่ทำงานของคุณเกินไป';