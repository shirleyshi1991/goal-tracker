# Goal Tracker

个人目标追踪的数据管道：**Google Health（Fitbit）→ Google 表格 → Dashboard**

```
Google Health API ──(Apps Script，每天 07:00 / 19:00)──▶ 习惯追踪表
                                                         ├─ Health Daily     步数、AZM、运动、体重、总消耗
                                                         ├─ Daily Check-ins  习惯打卡
                                                         ├─ Food Log         饮食记录
                                                         └─ Goals            目标与检查点
                                                                  │
                                                                  ▼
                                                     Claude Dashboard（实时读表）
```

| 目录 | 内容 |
|---|---|
| `apps-script/` | Apps Script 代码，用 [clasp](https://github.com/google/clasp) 同步到 Google |
| `docs/` | GitHub Pages：应用首页和隐私政策，填 OAuth 同意屏幕时用 |

## Apps Script 文件

| 文件 | 作用 |
|---|---|
| `Config.js` | 常量：表名、时区、API 地址、列号 |
| `Auth.js` | OAuth 授权，`doGet` 重新授权网页 |
| `Sync.js` | `syncHealth` / `backfill` / `installTriggers` / `testConnection` |
| `HealthApi.js` | 调 Google Health API |
| `Sheet.js` | 按日期写入 Health Daily |
| `Notify.js` | 同步失败发邮件、授权快过期提前提醒、`testNotify` |
| `Utils.js` | 日期工具 |

脚本属性（Apps Script → 项目设置 → 脚本属性）：

| 名称 | 必填 | 说明 |
|---|---|---|
| `CLIENT_ID` / `CLIENT_SECRET` | 是 | Google Cloud 里 OAuth 客户端的 ID 和密钥 |
| `AUTH_TTL_DAYS` | 否 | 授权有效天数，默认 7（OAuth 应用在"测试"状态）。发布到正式版后设成 `0` |
| `NOTIFY_EMAIL` | 否 | 提醒发到哪个邮箱，默认是运行脚本的 Google 账号 |

## 更新代码到 Apps Script

### 方法 A：clasp（推荐）

只需设置一次：

```bash
npm install -g @google/clasp
clasp login                                  # 浏览器里登录 Google 账号
```

1. 打开 <https://script.google.com/home/usersettings>，把 **Google Apps Script API** 打开
2. `cp .clasp.json.example .clasp.json`，把 Apps Script「项目设置 → 脚本 ID」填进去
3. **第一次**先拉一下线上的 manifest（里面有 OAuth2 库的版本号）：
   ```bash
   clasp pull
   rm apps-script/Code.js      # 线上的旧单文件版本，内容已经拆进其他文件了
   git add apps-script/appsscript.json && git commit -m "Add Apps Script manifest"
   ```

之后每次改完代码：

```bash
clasp push        # 推到 Apps Script（会替换线上所有文件）
git push          # 推到 GitHub
```

> `appsscript.json` 里手动列出了 `oauthScopes`，所以 Apps Script 不会自动识别权限。
> 代码里用到新的 Google 服务时，要把对应的 scope 加进这个列表，否则运行时会报
> "Specified permissions are not sufficient"。

### 方法 B：手动复制

在 Apps Script 编辑器里删掉 `Code.gs`，再把 `apps-script/` 下每个 `.js` 文件新建成同名的 `.gs` 文件，内容粘贴进去。

## 第一次部署 / 换电脑后

1. 脚本属性填好 `CLIENT_ID`、`CLIENT_SECRET`
2. 运行 `showRedirectUri`，把打印的地址加进 OAuth 客户端的「已获授权的重定向 URI」
3. 运行 `authorize`，打开日志里的链接，同意授权
4. 运行 `testConnection` 确认连通，再运行 `backfill` 回填 30 天
5. 运行 `installTriggers` 装定时同步
6. 运行 `testNotify`，确认能收到提醒邮件（第一次会要求授权发邮件）

### 一键重新授权网页（选做，推荐）

部署 → 新建部署 → 类型选**网页应用**：「执行身份」选**我**，「谁可以访问」选**只有我自己**。
部署好以后，提醒邮件里会直接带这个网址，打开点一下按钮就能重新授权，不用进编辑器。

## 授权每 7 天失效的问题

原因：Google Cloud 里的 OAuth 应用还是**测试**状态，Google 发的 refresh token 7 天后过期。

**根本解决：把 OAuth 应用发布到正式版**

1. 在仓库 Settings → Pages 选 **Deploy from a branch**，分支 `main`，目录 `/docs`。
   发布后网址是：
   - 首页：<https://shirleyshi1991.github.io/goal-tracker/>
   - 隐私政策：<https://shirleyshi1991.github.io/goal-tracker/privacy.html>
2. 在 [Google Search Console](https://search.google.com/search-console) 添加网址前缀资源
   `https://shirleyshi1991.github.io/`，选 **HTML 文件**验证。注意要验证的是根目录，
   验证文件要放到一个叫 `shirleyshi1991.github.io` 的仓库里（只有那个仓库对应根目录）。
3. Google Cloud Console → Google Auth Platform：
   - **Branding**：填应用首页、隐私政策链接，「已获授权的网域」填 `shirleyshi1991.github.io`
   - **Audience** → **Publish app**
4. 重新授权一次，把脚本属性 `AUTH_TTL_DAYS` 设成 `0`

**还没发布之前：** `syncHealth` 失败时会发邮件（每天最多一封），授权满 6 天时也会提前提醒，
点邮件里的链接重新授权就行，漏掉的天数会自动补上。

## 后续可以做

- [ ] 饮食记录自动估算热量和蛋白质
- [ ] 数据校验：漏打卡、体重异常跳变、重复行
- [ ] 新目标类型（阅读、存钱……）的统一表格格式
