import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/th';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('th');

export const BANGKOK_TZ = 'Asia/Bangkok';

export const nowBkk = () => dayjs().tz(BANGKOK_TZ);

export const combineBkk = (date, time) =>
  dayjs.tz(`${date} ${time}`, 'YYYY-MM-DD HH:mm', BANGKOK_TZ);

export const formatThaiDate = (value) =>
  dayjs(value).tz(BANGKOK_TZ).format('D MMMM YYYY');

export default dayjs;