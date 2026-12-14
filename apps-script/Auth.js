/**
 * 授权（OAuth2 库，库 ID 1B7FSrk5Zi6L1rSxxTDgDEUsPzlukDsi4KGuTMorsTQHhGBzBkMun4iDF）
 *
 * Google Health API 只接受"只含 health scope"的 token，所以不能用 ScriptApp.getOAuthToken()，
 * 改用 OAuth2 库单独授权。Client ID / Secret 放在脚本属性里，不写进代码。
 *
 *   showRedirectUri() — 打印 OAuth 客户端要填的 redirect URI
 *   authorize()       — 打印授权链接，打开并同意一次即可（之后自动用 refresh token）
 *   resetAuth()       — 清除授权，重新来过
 *   doGet()           — 部署成网页应用后，打开网址就能重新授权（邮件提醒里会带这个链接）
 */

function getService_() {
  const p = PropertiesService.getScriptProperties();
  return OAuth2.createService('googlehealth')
    .setAuthorizationBaseUrl('https://accounts.google.com/o/oauth2/v2/auth')
    .setTokenUrl('https://oauth2.googleapis.com/token')
    .setClientId(p.getProperty('CLIENT_ID'))
    .setClientSecret(p.getProperty('CLIENT_SECRET'))
    .setCallbackFunction('authCallback')
    .setPropertyStore(PropertiesService.getUserProperties())
    .setScope(HEALTH_SCOPES.join(' '))
    .setParam('access_type', 'offline')
    .setParam('prompt', 'consent');
}

function showRedirectUri() {
  Logger.log('Authorized redirect URI：\n' + OAuth2.getRedirectUri());
}

function authorize() {
  const s = getService_();
  if (s.hasAccess()) {
    Logger.log('已经授权过了，可以直接运行 testConnection');
    return;
  }
  Logger.log('复制下面的链接到浏览器打开，同意授权：\n' + s.getAuthorizationUrl());
}

function authCallback(request) {
  const ok = getService_().handleCallback(request);
  if (ok) markAuthorized_();
  return HtmlService.createHtmlOutput(ok
    ? '授权成功，可以关掉这个页面。下一次定时同步会自动补上漏掉的天数，想马上补可以在 Apps Script 里运行 syncHealth（漏了很多天就运行 backfill）。'
    : '授权失败，请回到 Apps Script 重新运行 authorize。');
}

function resetAuth() {
  getService_().reset();
  Logger.log('授权已清除');
}

/**
 * 重新授权网页。部署方式：部署 → 新建部署 → 网页应用，
 * "执行身份"选"我"，"谁可以访问"选"只有我自己"。
 * 每次打开都会生成一条新的授权链接（链接本身大约一小时内有效）。
 */
function doGet() {
  const s = getService_();
  const status = s.hasAccess() ? '目前授权有效。' : '授权已失效，需要重新授权。';
  const url = s.getAuthorizationUrl();
  const html =
    '<div style="font-family:system-ui,sans-serif;max-width:480px;margin:48px auto;line-height:1.6">' +
    '<h2>Goal Tracker · Google Health 授权</h2>' +
    '<p>' + status + '</p>' +
    '<p><a href="' + url + '" target="_top" style="display:inline-block;padding:10px 18px;background:#1a73e8;color:#fff;border-radius:6px;text-decoration:none">重新授权 Google Health</a></p>' +
    '<p style="color:#666;font-size:14px">看到"此应用未经验证"时，点 高级 → 继续前往。</p>' +
    '</div>';
  return HtmlService.createHtmlOutput(html).setTitle('Google Health 授权');
}

/** 记下授权时间，用来在过期前提醒。 */
function markAuthorized_() {
  const p = PropertiesService.getScriptProperties();
  p.setProperty('AUTH_AT', new Date().toISOString());
  p.deleteProperty('EXPIRY_REMINDED_FOR');
  p.deleteProperty('LAST_ERROR_MAIL');
}
