/**
 * Google Health API (Fitbit) → "Health Daily" tab
 *
 * 每天把步数、Active Zone Minutes、运动记录、体重、总消耗写进 Health Daily。
 * 只写 A–F 列、I 列（Source）和 K 列（总消耗），不碰 G/H 公式列和 J 列备注。
 *
 * 文件分工：
 *   Config.js     常量
 *   Auth.js       OAuth 授权（OAuth2 库）+ 重新授权网页（doGet）
 *   Sync.js       入口函数：syncHealth / backfill / installTriggers / testConnection
 *   HealthApi.js  调 Google Health API
 *   Sheet.js      写表
 *   Notify.js     失败邮件 + 授权快过期提醒
 *   Utils.js      日期工具
 *
 * 脚本属性（项目设置 → 脚本属性）：
 *   CLIENT_ID, CLIENT_SECRET   必填，OAuth 客户端
 *   AUTH_TTL_DAYS              选填，授权有效天数。OAuth 应用还在"测试"状态时是 7（默认）；
 *                              发布到正式版后设成 0，关掉"快过期"提醒
 *   NOTIFY_EMAIL               选填，提醒发到哪个邮箱，默认是运行脚本的账号
 */

const SHEET_NAME = 'Health Daily';
const TZ = 'Europe/Berlin';
const API = 'https://health.googleapis.com/v4/users/me/dataTypes/';
const SOURCE_LABEL = 'Google Health API';
const MIN_EXERCISE_MINUTES = 5; // 短于这个分钟数的运动记录不同步
const HEALTH_SCOPES = [
  'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
  'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly',
];

// Health Daily 的列号（1 = A）
const COL = {
  date: 1,     // A
  steps: 2,    // B
  azm: 3,      // C
  exNames: 4,  // D
  exMin: 5,    // E
  weight: 6,   // F
  source: 9,   // I
  burned: 11,  // K
};
