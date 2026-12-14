/** 日期工具 */

function todayStr_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}

function addDays_(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return Utilities.formatDate(dt, 'UTC', 'yyyy-MM-dd');
}

function civil_(s) {
  const [y, m, d] = s.split('-').map(Number);
  return { date: { year: y, month: m, day: d }, time: { hours: 0, minutes: 0, seconds: 0 } };
}

function civilToStr_(c) {
  const d = c.date;
  return d.year + '-' + String(d.month).padStart(2, '0') + '-' + String(d.day).padStart(2, '0');
}

function intervalDay_(iv) {
  if (iv.civilStartTime && iv.civilStartTime.date) return civilToStr_(iv.civilStartTime);
  if (iv.startTime) return Utilities.formatDate(new Date(iv.startTime), TZ, 'yyyy-MM-dd');
  return null;
}

function durationSec_(s) {
  if (!s) return 0;
  return parseFloat(String(s).replace('s', '')) || 0;
}

function dayStr_(val) {
  if (val instanceof Date) return Utilities.formatDate(val, TZ, 'yyyy-MM-dd');
  return String(val).trim().slice(0, 10);
}
