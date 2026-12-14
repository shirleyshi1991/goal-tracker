/**
 * 入口函数
 *
 *   testConnection()  — 打印昨天的原始返回，用来确认连通
 *   backfill()        — 回填最近 30 天（拿步数基线和体重起点）
 *   syncHealth()      — 日常同步最近 3 天（手表晚同步的数据也能补上）；出错会发邮件
 *   installTriggers() — 装定时触发器：每天 07:00 和 19:00 各跑一次 syncHealth
 */

function syncHealth() {
  try {
    syncLastDays_(3);
    PropertiesService.getScriptProperties().deleteProperty('LAST_ERROR_MAIL');
  } catch (e) {
    notifyFailure_(e);
    throw e; // 让执行记录里也显示失败
  }
  remindBeforeExpiry_();
}

function backfill() {
  syncLastDays_(30);
}

function installTriggers() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'syncHealth')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncHealth').timeBased().atHour(7).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('syncHealth').timeBased().atHour(19).everyDays(1).inTimezone(TZ).create();
  Logger.log('已安装：每天 07:00 和 19:00 同步');
}

function testConnection() {
  const y = addDays_(todayStr_(), -1);
  const t = todayStr_();
  const body = { range: { start: civil_(y), end: civil_(t) }, windowSizeDays: 1 };
  Logger.log('steps → ' + JSON.stringify(call_('post', API + 'steps/dataPoints:dailyRollUp', body)));
  Logger.log('weight → ' + JSON.stringify(call_('post', API + 'weight/dataPoints:dailyRollUp', body)));
  const f = 'exercise.interval.civil_start_time >= "' + y + '" AND exercise.interval.civil_start_time < "' + t + '"';
  Logger.log('exercise → ' + JSON.stringify(call_('get', API + 'exercise/dataPoints?pageSize=25&filter=' + encodeURIComponent(f))));
}

function syncLastDays_(n) {
  const today = todayStr_();
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push(addDays_(today, -i));
  const start = days[0];
  const end = addDays_(today, 1); // dailyRollUp 的 end 是开区间：明天 00:00

  const steps = dailyRollUp_('steps', start, end, p =>
    p.steps ? Number(p.steps.countSum) : null);

  // 三个心率区间的分钟数相加。Fitbit app 里有氧/峰值区间按双倍计，所以会比 app 显示的 AZM 小一些。
  const azm = dailyRollUp_('active-zone-minutes', start, end, p => {
    const a = p.activeZoneMinutes;
    if (!a) return null;
    return Number(a.sumInFatBurnHeartZone || 0) + Number(a.sumInCardioHeartZone || 0) + Number(a.sumInPeakHeartZone || 0);
  });

  const weight = dailyRollUp_('weight', start, end, p =>
    p.weight && p.weight.weightGramsAvg ? Math.round(p.weight.weightGramsAvg / 100) / 10 : null);

  // Fitbit 估算的当天总消耗（基础代谢 + 活动），单位 kcal
  const burned = dailyRollUp_('total-calories', start, end, p =>
    p.totalCalories && p.totalCalories.kcalSum != null ? Math.round(p.totalCalories.kcalSum) : null);

  const ex = exercises_(start, end);

  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  let written = 0;
  days.forEach(day => {
    if (upsertRow_(sh, day, {
      steps: steps[day],
      azm: azm[day],
      weight: weight[day],
      burned: burned[day],
      exNames: ex[day] ? ex[day].names.join('; ') : undefined,
      exMin: ex[day] ? ex[day].minutes : undefined,
    })) written++;
  });
  Logger.log('同步完成：' + start + ' ~ ' + today + '，写入 ' + written + ' 天');
}
