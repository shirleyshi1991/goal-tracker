/**
 * 邮件提醒
 *
 *   notifyFailure_(e)    — 同步出错时发邮件，每天最多一封
 *   remindBeforeExpiry_() — 授权快满 AUTH_TTL_DAYS 天时提前一天提醒（只提醒一次）
 *   testNotify()         — 手动运行，发一封测试邮件，确认能收到
 */

function notifyFailure_(e) {
  const p = PropertiesService.getScriptProperties();
  const today = todayStr_();
  if (p.getProperty('LAST_ERROR_MAIL') === today) return;

  const msg = String(e && e.message ? e.message : e);
  const authLost = /授权|invalid_grant|401|unauthori[sz]ed|token/i.test(msg);
  const lines = [
    'Health Daily 同步失败（' + today + '）。',
    '',
    '错误信息：',
    msg,
    '',
  ];
  if (authLost) {
    lines.push('看起来是 Google Health 授权失效了。重新授权：');
    lines.push(reauthHint_());
    lines.push('');
    lines.push('授权好之后，下一次定时同步会自动补上最近 3 天；漏了更久就在 Apps Script 里运行 backfill。');
  } else {
    lines.push('打开 Apps Script 看执行记录：' + editorUrl_());
  }
  safeMail_('[Goal Tracker] 同步失败' + (authLost ? '：需要重新授权' : ''), lines.join('\n'));
  p.setProperty('LAST_ERROR_MAIL', today);
}

function remindBeforeExpiry_() {
  try {
    const p = PropertiesService.getScriptProperties();
    const ttl = Number(p.getProperty('AUTH_TTL_DAYS') || 7);
    const authAt = p.getProperty('AUTH_AT');
    if (!ttl || !authAt) return;
    if (p.getProperty('EXPIRY_REMINDED_FOR') === authAt) return;

    const ageDays = (Date.now() - new Date(authAt).getTime()) / 86400000;
    if (ageDays < ttl - 1) return;

    safeMail_('[Goal Tracker] Google Health 授权明天过期',
      'Google Health 授权是 ' + authAt.slice(0, 10) + ' 做的，大约 ' + ttl + ' 天后失效。\n' +
      '现在顺手重新授权一下，就不会断：\n' + reauthHint_() + '\n\n' +
      '（OAuth 应用发布到正式版后，在脚本属性里把 AUTH_TTL_DAYS 设成 0，就不会再收到这个提醒。）');
    p.setProperty('EXPIRY_REMINDED_FOR', authAt);
  } catch (err) {
    Logger.log('过期提醒没发出去：' + err);
  }
}

function testNotify() {
  safeMail_('[Goal Tracker] 测试邮件', '能收到这封邮件，说明提醒设置好了。\n\n重新授权入口：\n' + reauthHint_());
  Logger.log('测试邮件已发送到 ' + notifyEmail_());
}

function reauthHint_() {
  const web = webAppUrl_();
  if (web) return '打开 ' + web + ' ，点"重新授权 Google Health"。';
  return '打开 ' + editorUrl_() + ' ，运行 resetAuth，再运行 authorize，打开日志里的链接同意授权。';
}

function webAppUrl_() {
  try {
    return ScriptApp.getService().getUrl() || null;
  } catch (err) {
    return null;
  }
}

function editorUrl_() {
  return 'https://script.google.com/home/projects/' + ScriptApp.getScriptId() + '/edit';
}

function notifyEmail_() {
  return PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL') ||
    Session.getEffectiveUser().getEmail();
}

function safeMail_(subject, body) {
  try {
    MailApp.sendEmail(notifyEmail_(), subject, body);
  } catch (err) {
    Logger.log('邮件发送失败：' + err);
  }
}
