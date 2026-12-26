import { LEAVE_TYPES } from '../constants';

const DAY_MS = 24 * 60 * 60 * 1000;

// สถิติการลานับเฉพาะ ลาป่วย / ลาพักร้อน / ลากิจ (ไม่รวม WFH)
export const LEAVE_STAT_KEYS = LEAVE_TYPES
  .filter((type) => type.key !== 'wfh')
  .map((type) => type.key);

function parseApiDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  return {
    date: `${year}-${month}-${day}`,
    utc: Date.UTC(Number(year), Number(month) - 1, Number(day)),
  };
}

export function getBangkokToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

function getTypeKey(event) {
  const ids = [
    event?.subcalendar_id,
    ...(Array.isArray(event?.subcalendar_ids) ? event.subcalendar_ids : []),
  ];
  for (const id of ids) {
    const type = LEAVE_TYPES.find((item) => Number(item.id) === Number(id));
    if (type) return type.key;
  }
  return null;
}

export function getPersonName(event) {
  // ใช้เฉพาะ remote_id (readonly ใน Teamup) เท่านั้น ไม่ใช้ title เพราะแก้ไขได้
  return typeof event?.remote_id === 'string' ? event.remote_id.trim() : '';
}

function getPersonKey(event) {
  const remoteId = getPersonName(event);
  if (remoteId) return `remote:${remoteId}`;
  // ข้อมูลเก่าที่ยังไม่มี remote_id ใช้ title เป็นตัวจับคู่แทน
  const title = typeof event?.title === 'string' ? event.title.trim() : '';
  if (title) return `title:${title}`;
  return `id:${event?.id ?? ''}`;
}

// รวม record ของคนเดิม + ประเภทเดิม ที่วันที่ต่อเนื่องกันหรือทับกัน ให้เป็น 1 ครั้ง
// เช่น ลา 3 วันใน record เดียว = 1 ครั้ง หรือส่งแยกวันติดกัน 3 record ก็ = 1 ครั้ง
function mergeIntoRequests(events) {
  const groups = new Map();

  for (const event of events) {
    if (event?.delete_dt) continue;
    const typeKey = getTypeKey(event);
    if (!typeKey) continue;
    const start = parseApiDate(event?.start_dt);
    if (!start) continue;
    const end = parseApiDate(event?.end_dt) ?? start;

    const item = {
      typeKey,
      personKey: getPersonKey(event),
      personName: getPersonName(event),
      startUtc: start.utc,
      endUtc: Math.max(end.utc, start.utc),
    };
    const groupKey = `${item.personKey}|${item.typeKey}`;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(item);
  }

  const requests = [];

  for (const group of groups.values()) {
    group.sort((a, b) => a.startUtc - b.startUtc || a.endUtc - b.endUtc);
    let current = { ...group[0] };

    for (let i = 1; i < group.length; i += 1) {
      const next = group[i];
      // next เริ่มวันถัดไปพอดี หรือทับกับช่วงเดิม => ถือเป็นการลาครั้งเดียวกัน
      if (next.startUtc <= current.endUtc + DAY_MS) {
        current.endUtc = Math.max(current.endUtc, next.endUtc);
        if (!current.personName && next.personName) current.personName = next.personName;
      } else {
        requests.push(current);
        current = { ...next };
      }
    }
    requests.push(current);
  }

  return requests;
}

export function buildLeaveStats(events, options = {}) {
  const list = Array.isArray(events) ? events : [];
  const todayDate = options.today || getBangkokToday();
  const todayUtc = parseApiDate(`${todayDate}T00:00:00`)?.utc ?? 0;
  const currentMonthIndex = Number(todayDate.slice(5, 7)) - 1;

  const requests = mergeIntoRequests(list);

  const monthly = Object.fromEntries(LEAVE_STAT_KEYS.map((key) => [key, Array(12).fill(0)]));
  const totals = Object.fromEntries(LEAVE_STAT_KEYS.map((key) => [key, 0]));
  const personMap = new Map();
  let todayLeaveCount = 0;

  // WFH เก็บแยกต่างหาก ไม่ปนกับสถิติการลา
  const wfhMonthly = Array(12).fill(0);
  let wfhTotal = 0;
  let wfhTodayCount = 0;

  for (const request of requests) {
    // นับจำนวนครั้ง: 1 request (หลังรวมวันต่อเนื่อง) = 1 ครั้ง
    const monthIndex = new Date(request.startUtc).getUTCMonth();
    const inYearMonth = monthIndex >= 0 && monthIndex < 12;
    const coversToday = request.startUtc <= todayUtc && todayUtc <= request.endUtc;

    if (request.typeKey === 'wfh') {
      if (inYearMonth) {
        wfhMonthly[monthIndex] += 1;
        wfhTotal += 1;
      }
      if (coversToday) wfhTodayCount += 1;
      continue;
    }

    if (inYearMonth) {
      monthly[request.typeKey][monthIndex] += 1;
      totals[request.typeKey] += 1;
    }

    // สถิติรายคนใช้เฉพาะรายการที่มี remote_id (readonly) เท่านั้น
    if (request.personName) {
      if (!personMap.has(request.personName)) {
        personMap.set(request.personName, {
          name: request.personName,
          count: 0,
          byType: Object.fromEntries(LEAVE_STAT_KEYS.map((key) => [key, 0])),
        });
      }
      const person = personMap.get(request.personName);
      person.count += 1;
      person.byType[request.typeKey] += 1;
    }

    // "พบรายการลาวันนี้" นับจำนวนครั้งการลาที่คลุมวันนี้
    if (coversToday) todayLeaveCount += 1;
  }

  const people = [...personMap.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'th'),
  );

  const monthLeaveCount = LEAVE_STAT_KEYS
    .reduce((sum, key) => sum + monthly[key][currentMonthIndex], 0);

  const yearLeaveCount = LEAVE_STAT_KEYS
    .reduce((sum, key) => sum + totals[key], 0);

  return {
    year: options.year ?? Number(todayDate.slice(0, 4)),
    monthly,
    totals,
    totalCount: yearLeaveCount,
    people,
    kpis: {
      todayLeaveCount,
      monthLeaveCount,
      yearLeaveCount,
    },
    wfh: {
      monthly: wfhMonthly,
      todayCount: wfhTodayCount,
      monthCount: wfhMonthly[currentMonthIndex] ?? 0,
      yearCount: wfhTotal,
    },
  };
}
