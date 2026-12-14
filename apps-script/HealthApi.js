/** Google Health API 调用 */

function dailyRollUp_(type, startStr, endStr, extract) {
  const out = {};
  let pageToken;
  do {
    const body = { range: { start: civil_(startStr), end: civil_(endStr) }, windowSizeDays: 1 };
    if (pageToken) body.pageToken = pageToken;
    const res = call_('post', API + type + '/dataPoints:dailyRollUp', body);
    (res.rollupDataPoints || []).forEach(p => {
      const v = extract(p);
      if (v !== null && v !== undefined && !isNaN(v)) out[civilToStr_(p.civilStartTime)] = v;
    });
    pageToken = res.nextPageToken;
  } while (pageToken);
  return out;
}

function exercises_(startStr, endStr) {
  const out = {};
  const filter = 'exercise.interval.civil_start_time >= "' + startStr + '" AND exercise.interval.civil_start_time < "' + endStr + '"';
  let pageToken;
  do {
    let url = API + 'exercise/dataPoints?pageSize=25&filter=' + encodeURIComponent(filter);
    if (pageToken) url += '&pageToken=' + encodeURIComponent(pageToken);
    const res = call_('get', url);
    (res.dataPoints || []).forEach(p => {
      const e = p.exercise;
      if (!e || !e.interval) return;
      const day = intervalDay_(e.interval);
      if (!day) return;
      let sec = durationSec_(e.activeDuration);
      if (!sec && e.interval.startTime && e.interval.endTime) {
        sec = (new Date(e.interval.endTime) - new Date(e.interval.startTime)) / 1000;
      }
      const min = Math.round(sec / 60);
      if (min < MIN_EXERCISE_MINUTES) return; // 误触或自动识别出来的极短记录，不算
      const name = e.displayName || e.exerciseType || 'Exercise';
      if (!out[day]) out[day] = { names: [], minutes: 0 };
      out[day].names.push(name + ' ' + min + 'min');
      out[day].minutes += min;
    });
    pageToken = res.nextPageToken;
  } while (pageToken);
  return out;
}

function call_(method, url, body) {
  const service = getService_();
  if (!service.hasAccess()) throw new Error('还没授权 Google Health：先运行 authorize()，打开日志里的链接同意授权。');
  const opt = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + service.getAccessToken() },
  };
  if (body) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(body);
  }
  const r = UrlFetchApp.fetch(url, opt);
  const code = r.getResponseCode();
  if (code >= 300) {
    throw new Error(method.toUpperCase() + ' ' + url + ' → ' + code + ': ' + r.getContentText().slice(0, 800));
  }
  return JSON.parse(r.getContentText() || '{}');
}
