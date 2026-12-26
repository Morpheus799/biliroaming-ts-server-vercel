import type { NextApiRequest, NextApiResponse } from "next";
import { setCacheHeaders } from "../../../src/utils/_http";

const renderAdminHtml = (): string => {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>Admin Console</title>
<style>
  :root {
    --bg: #0f172a;
    --panel: #1e293b;
    --panel-alt: #162032;
    --border: #334155;
    --text: #e2e8f0;
    --muted: #94a3b8;
    --accent: #38bdf8;
    --accent-hover: #0ea5e9;
    --danger: #f87171;
    --ok: #34d399;
    --warn: #fbbf24;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 14px;
    line-height: 1.5;
  }
  .hidden { display: none !important; }
  .login-wrap {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }
  .login-card {
    width: 100%;
    max-width: 380px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 28px;
  }
  .login-card h1 {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 600;
  }
  .login-card p {
    margin: 0 0 20px;
    color: var(--muted);
    font-size: 13px;
  }
  .app-shell {
    max-width: 1080px;
    margin: 0 auto;
    padding: 20px 16px 48px;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 20px;
  }
  header h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
  }
  .nav-tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .tab-btn {
    padding: 8px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel);
    color: var(--text);
    cursor: pointer;
    font-size: 14px;
  }
  .tab-btn.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #0f172a;
    font-weight: 600;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 14px;
    margin-bottom: 18px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 16px 18px;
    margin-bottom: 16px;
  }
  .card h2 {
    margin: 0 0 12px;
    font-size: 15px;
    font-weight: 600;
  }
  .metric-label {
    color: var(--muted);
    font-size: 12px;
    margin-bottom: 4px;
  }
  .metric-value {
    font-size: 16px;
    font-weight: 600;
    word-break: break-all;
  }
  .metric-sub {
    color: var(--muted);
    font-size: 12px;
    margin-top: 4px;
    word-break: break-all;
  }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
  }
  .badge-ok { background: rgba(52, 211, 153, 0.16); color: var(--ok); }
  .badge-warn { background: rgba(251, 191, 36, 0.16); color: var(--warn); }
  .badge-err { background: rgba(248, 113, 113, 0.16); color: var(--danger); }
  .badge-muted { background: rgba(148, 163, 184, 0.16); color: var(--muted); }
  label {
    display: block;
    font-size: 13px;
    color: var(--muted);
    margin-bottom: 6px;
  }
  input[type="text"],
  input[type="password"],
  input[type="number"],
  select,
  textarea {
    width: 100%;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel-alt);
    color: var(--text);
    font-size: 14px;
    font-family: inherit;
  }
  textarea { min-height: 70px; resize: vertical; }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel-alt);
    color: var(--text);
    cursor: pointer;
    font-size: 13px;
  }
  .btn:hover { border-color: var(--accent); }
  .btn-primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #0f172a;
    font-weight: 600;
  }
  .btn-primary:hover { background: var(--accent-hover); }
  .btn-danger {
    border-color: rgba(248, 113, 113, 0.5);
    color: var(--danger);
  }
  .btn-danger:hover { background: rgba(248, 113, 113, 0.12); }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: flex-end;
  }
  .field { flex: 1 1 200px; min-width: 160px; }
  .switch-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 10px;
    margin-bottom: 16px;
  }
  .switch-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel-alt);
    cursor: pointer;
    color: var(--text);
    margin: 0;
  }
  .switch-item span { font-size: 13px; }
  .switch-item small { display: block; color: var(--muted); font-size: 11px; }
  .region-bar {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }
  .region-bar label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--text);
    cursor: pointer;
    padding: 6px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel-alt);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th, td {
    text-align: left;
    padding: 9px 10px;
    border-bottom: 1px solid var(--border);
  }
  th { color: var(--muted); font-weight: 500; }
  .toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    max-width: 420px;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--accent);
    color: var(--text);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    z-index: 999;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .err-text { color: var(--danger); font-size: 13px; margin-top: 10px; }
  .note { color: var(--muted); font-size: 12px; margin-top: 8px; }
  .actions-bar { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
</style>
</head>
<body>

<div id="login-view" class="login-wrap hidden">
  <div class="login-card">
    <h1>管理员登录</h1>
    <p>请输入服务端配置的 ADMIN_SECRET 密码。</p>
    <form id="login-form">
      <label for="pwd-input">管理密码</label>
      <input id="pwd-input" type="password" autocomplete="current-password" required />
      <div class="actions-bar">
        <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;">登录</button>
      </div>
      <div id="login-err" class="err-text hidden"></div>
    </form>
  </div>
</div>

<div id="app-view" class="app-shell hidden">
  <header>
    <div>
      <h1>BiliRoaming 服务端管理台</h1>
      <div id="hdr-sub" class="note mono"></div>
    </div>
    <div class="row" style="gap:8px;">
      <button id="btn-refresh-all" class="btn" type="button">刷新数据</button>
      <button id="btn-logout" class="btn btn-danger" type="button">退出登录</button>
    </div>
  </header>

  <div class="nav-tabs">
    <button class="tab-btn active" data-tab="overview" type="button">系统概览</button>
    <button class="tab-btn" data-tab="settings" type="button">运行时设置</button>
    <button class="tab-btn" data-tab="whitelist" type="button">黑白名单与 UID 查询</button>
  </div>

  <!-- Tab 1: Overview -->
  <section id="tab-overview">
    <div class="grid">
      <div class="card">
        <div class="metric-label">出口 IP 与地区</div>
        <div id="ov-zone-main" class="metric-value">-</div>
        <div id="ov-zone-sub" class="metric-sub mono">-</div>
      </div>
      <div class="card">
        <div class="metric-label">存储后端与数据库状态</div>
        <div id="ov-storage-main" class="metric-value">-</div>
        <div id="ov-storage-sub" class="metric-sub">-</div>
      </div>
      <div class="card">
        <div class="metric-label">安全防护状态</div>
        <div id="ov-sec-main" class="metric-value">-</div>
        <div id="ov-sec-sub" class="metric-sub mono">-</div>
      </div>
      <div class="card">
        <div class="metric-label">服务版本与运行时间</div>
        <div id="ov-ver-main" class="metric-value mono">-</div>
        <div id="ov-ver-sub" class="metric-sub">-</div>
      </div>
    </div>

    <div class="card">
      <h2>运维操作</h2>
      <div class="actions-bar" style="margin-top:0;">
        <button id="btn-refresh-zone" class="btn" type="button">重新检测出口 IP</button>
        <button id="btn-check-db" class="btn" type="button">检测数据库连接</button>
        <button id="btn-clean-cache" class="btn btn-danger" type="button">清空全部缓存</button>
      </div>
      <div id="ov-mount-info" class="note mono"></div>
    </div>
  </section>

  <!-- Tab 2: Runtime Settings -->
  <section id="tab-settings" class="hidden">
    <div class="card">
      <h2>运行时配置（支持保存至 Firestore 持久化）</h2>
      <div id="set-persist-note" class="note" style="margin-top:0;margin-bottom:14px;"></div>

      <label>允许锁区范围（BLOCK_REGION）</label>
      <div class="region-bar">
        <label><input type="checkbox" name="region" value="tw" /> tw（台湾）</label>
        <label><input type="checkbox" name="region" value="hk" /> hk（香港）</label>
        <label><input type="checkbox" name="region" value="cn" /> cn（大陆）</label>
        <label><input type="checkbox" name="region" value="th" /> th（泰国/东南亚）</label>
      </div>

      <div class="switch-grid">
        <label class="switch-item">
          <div><span>开启白名单模式</span><small>WHITELIST_ENABLED</small></div>
          <input type="checkbox" id="cfg-whitelist_enabled" />
        </label>
        <label class="switch-item">
          <div><span>开启黑名单模式</span><small>BLACKLIST_ENABLED</small></div>
          <input type="checkbox" id="cfg-blacklist_enabled" />
        </label>
        <label class="switch-item">
          <div><span>允许 Web 端调用</span><small>WEB_ON</small></div>
          <input type="checkbox" id="cfg-web_on" />
        </label>
        <label class="switch-item">
          <div><span>允许 B站 Referer 放行</span><small>PASS_WEB_ON_CHECK</small></div>
          <input type="checkbox" id="cfg-pass_web_on_check" />
        </label>
        <label class="switch-item">
          <div><span>强制登录可用</span><small>NEED_LOGIN</small></div>
          <input type="checkbox" id="cfg-need_login" />
        </label>
        <label class="switch-item">
          <div><span>白名单复用 VIP 缓存</span><small>WHITELIST_VIP_ENABLED</small></div>
          <input type="checkbox" id="cfg-whitelist_vip_enabled" />
        </label>
        <label class="switch-item">
          <div><span>校验 VIP 缓存等级</span><small>CHECK_VIP_ENABLED</small></div>
          <input type="checkbox" id="cfg-check_vip_enabled" />
        </label>
        <label class="switch-item">
          <div><span>解除 CDN bw 限速</span><small>TRY_UNBLOCK_CDN_SPEED</small></div>
          <input type="checkbox" id="cfg-try_unblock_CDN_speed_enabled" />
        </label>
        <label class="switch-item">
          <div><span>写入 Firestore 访问日志</span><small>FIRESTORE_LOG_ENABLED</small></div>
          <input type="checkbox" id="cfg-firestore_log_enabled" />
        </label>
        <label class="switch-item">
          <div><span>启用外部公共黑名单</span><small>PUBLIC_BLACKLIST_ENABLED</small></div>
          <input type="checkbox" id="cfg-public_blacklist_enabled" />
        </label>
      </div>

      <div class="row" style="margin-bottom:14px;">
        <div class="field" style="max-width:220px;">
          <label for="cfg-ver_min">最低 BiliRoaming 版本（VER_MIN，0 不限）</label>
          <input id="cfg-ver_min" type="number" min="0" step="1" />
        </div>
        <div class="field">
          <label for="cfg-allowed_uids">静态白名单 UID（逗号或空格分隔；非空时优先于数据库名单）</label>
          <input id="cfg-allowed_uids" type="text" placeholder="留空则改由 Firestore 名单控制" />
        </div>
      </div>

      <div class="row">
        <div class="field">
          <label for="cfg-block-ep">封禁 ep_id（逗号分隔）</label>
          <input id="cfg-block-ep" type="text" />
        </div>
        <div class="field">
          <label for="cfg-block-cid">封禁 cid（逗号分隔）</label>
          <input id="cfg-block-cid" type="text" />
        </div>
        <div class="field">
          <label for="cfg-block-avid">封禁 avid（逗号分隔）</label>
          <input id="cfg-block-avid" type="text" />
        </div>
        <div class="field">
          <label for="cfg-block-bvid">封禁 bvid（逗号分隔）</label>
          <input id="cfg-block-bvid" type="text" />
        </div>
      </div>

      <div class="actions-bar">
        <button id="btn-save-settings" class="btn btn-primary" type="button">保存设置</button>
        <button id="btn-reset-settings" class="btn btn-danger" type="button">恢复环境变量默认值</button>
      </div>
    </div>
  </section>

  <!-- Tab 3: Whitelist & UID Check -->
  <section id="tab-whitelist" class="hidden">
    <div class="card">
      <h2>UID 状态查询（替代原公开 /api/users/{uid}）</h2>
      <div class="row">
        <div class="field" style="max-width:260px;">
          <label for="chk-uid">Bilibili UID</label>
          <input id="chk-uid" type="number" min="1" placeholder="输入 UID" />
        </div>
        <button id="btn-check-uid" class="btn btn-primary" type="button">查询状态</button>
      </div>
      <div id="chk-uid-result" class="note mono"></div>
    </div>

    <div class="card">
      <h2>新增或更新数据库黑白名单</h2>
      <div class="row">
        <div class="field" style="max-width:200px;">
          <label for="wl-uid">UID</label>
          <input id="wl-uid" type="number" min="1" placeholder="数字 UID" />
        </div>
        <div class="field" style="max-width:180px;">
          <label for="wl-type">身份类型</label>
          <select id="wl-type">
            <option value="2">2 - 白名单</option>
            <option value="1">1 - 黑名单</option>
            <option value="0">0 - 普通用户</option>
          </select>
        </div>
        <div class="field">
          <label for="wl-reason">备注</label>
          <input id="wl-reason" type="text" placeholder="例如 self" />
        </div>
        <button id="btn-wl-save" class="btn btn-primary" type="button">写入名单</button>
      </div>
      <div id="wl-static-note" class="note"></div>
    </div>

    <div class="card">
      <h2>数据库用户列表</h2>
      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>UID</th>
              <th>类型</th>
              <th>备注</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody id="wl-tbody"></tbody>
        </table>
      </div>
    </div>
  </section>
</div>

<div id="toast" class="toast hidden"></div>

<script>
(function () {
  // 按浏览器实际访问路径自动推导管理 API 基址：
  // 经 Cloudflare Worker 隐藏前缀访问 /admin 时为 /api/admin；带前缀访问 /<prefix>/admin 时为 /<prefix>/api/admin。
  var API_BASE = (function () {
    var p = location.pathname;
    while (p.endsWith("/")) p = p.slice(0, -1);
    if (p.endsWith("/api/admin/ui")) return p.slice(0, -3);
    if (p.endsWith("/api/admin")) return p;
    if (p.endsWith("/admin")) return p.slice(0, -6) + "/api/admin";
    return "/api/admin";
  })();

  var $ = function (id) { return document.getElementById(id); };
  var toastTimer = null;

  function showToast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add("hidden"); }, 3500);
  }

  async function apiFetch(path, opts) {
    var init = Object.assign({ credentials: "same-origin", headers: {} }, opts || {});
    if (init.body && typeof init.body === "object") {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(init.body);
    }
    var res = await fetch(API_BASE + path, init);
    var data = await res.json().catch(function () { return {}; });
    if (res.status === 401) {
      showLogin();
      throw new Error("登录态已失效，请重新登录");
    }
    if (!res.ok) {
      throw new Error(data.message || data.mes || ("HTTP " + res.status));
    }
    return data;
  }

  function showLogin(errMsg) {
    $("app-view").classList.add("hidden");
    $("login-view").classList.remove("hidden");
    if (errMsg) {
      $("login-err").textContent = errMsg;
      $("login-err").classList.remove("hidden");
    } else {
      $("login-err").classList.add("hidden");
    }
  }

  function showApp() {
    $("login-view").classList.add("hidden");
    $("app-view").classList.remove("hidden");
  }

  function formatDuration(sec) {
    var s = Math.max(0, Number(sec || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var rem = s % 60;
    return h + "h " + m + "m " + rem + "s";
  }

  function populateSettingsForm(settings, persisted, hasOverrides, updatedAt) {
    var regions = Array.isArray(settings.block_region) ? settings.block_region : [];
    document.querySelectorAll('input[name="region"]').forEach(function (cb) {
      cb.checked = regions.indexOf(cb.value) >= 0;
    });

    [
      "whitelist_enabled",
      "blacklist_enabled",
      "web_on",
      "pass_web_on_check",
      "need_login",
      "whitelist_vip_enabled",
      "check_vip_enabled",
      "try_unblock_CDN_speed_enabled",
      "firestore_log_enabled",
      "public_blacklist_enabled",
    ].forEach(function (key) {
      var el = $("cfg-" + key);
      if (el) el.checked = Boolean(settings[key]);
    });

    $("cfg-ver_min").value = String(settings.ver_min ?? 0);
    $("cfg-allowed_uids").value = (settings.allowed_uids || []).join(", ");
    var bb = settings.block_bangumi || {};
    $("cfg-block-ep").value = (bb.ep || []).join(", ");
    $("cfg-block-cid").value = (bb.cid || []).join(", ");
    $("cfg-block-avid").value = (bb.avid || []).join(", ");
    $("cfg-block-bvid").value = (bb.bvid || []).join(", ");

    var note = "持久化后端：" + (persisted === "firestore" ? "Cloud Firestore（settings/runtime，缩容重启后自动恢复）" : "仅当前实例内存（未启用 Firestore）");
    if (hasOverrides && updatedAt) {
      note += " | 最近保存：" + new Date(updatedAt).toLocaleString();
    } else if (!hasOverrides) {
      note += " | 当前使用环境变量默认值";
    }
    $("set-persist-note").textContent = note;
  }

  async function loadOverview(skipZone) {
    var data = await apiFetch("/overview" + (skipZone ? "?skip_zone=1" : ""));
    var srv = data.server || {};
    var z = data.zone || null;

    $("hdr-sub").textContent = "API 挂载点: " + srv.api_mount_path + " | 管理台: " + srv.admin_ui_path;
    $("ov-ver-main").textContent = srv.version || "-";
    $("ov-ver-sub").textContent = "Node " + (srv.node_version || "-") + " | 运行 " + formatDuration(srv.uptime_sec);

    if (z) {
      $("ov-zone-main").textContent = [z.country, z.province, z.city].filter(Boolean).join(" ") || "-";
      $("ov-zone-sub").textContent = "IP: " + (z.addr || "-") + " | ISP: " + (z.isp || "-");
    } else if (!skipZone) {
      $("ov-zone-main").textContent = "查询失败";
      $("ov-zone-sub").textContent = data.zone_error || "-";
    }

    $("ov-storage-main").textContent = srv.storage_backend || "none";
    if (srv.storage_backend === "firestore") {
      $("ov-storage-sub").textContent = "DB: " + srv.firestore_database_id + " | 连接: " + (srv.firestore_connected ? "正常" : ("异常: " + (srv.firestore_error || "-")));
    } else {
      $("ov-storage-sub").textContent = "非 Firestore 后端";
    }

    var secFlags = [
      "回源密钥: " + (srv.origin_access_key_enabled ? "已开启" : "未开启"),
      "路由前缀: " + (srv.route_prefix ? "/" + srv.route_prefix : "未设置"),
      "公开接口: " + (srv.public_data_enabled ? "已开启" : "已禁用"),
    ];
    $("ov-sec-main").textContent = (srv.origin_access_key_enabled && !srv.public_data_enabled) ? "已加固" : "部分开放";
    $("ov-sec-sub").textContent = secFlags.join(" | ");

    var externalBase = location.host + (API_BASE.endsWith("/api/admin") ? API_BASE.slice(0, -"/api/admin".length) : "");
    $("ov-mount-info").textContent =
      "当前访问入口: " + externalBase + " | 源站内部挂载点: " + srv.api_mount_path;

    populateSettingsForm(
      data.settings || {},
      srv.storage_backend === "firestore" ? "firestore" : "memory",
      Boolean(data.has_overrides),
      data.overrides_updated_at
    );
  }

  async function loadWhitelist() {
    var data = await apiFetch("/whitelist?action=list");
    var staticList = data.static_allowed_uids || [];
    $("wl-static-note").textContent = staticList.length > 0
      ? "提示：当前存在静态白名单 ALLOWED_UIDS（" + staticList.join(", ") + "），鉴权优先匹配静态白名单；如需完全改用下方 Firestore 动态名单，请在「运行时设置」清空静态白名单 UID 并保存。"
      : "当前未设置静态白名单 ALLOWED_UIDS，鉴权由下方数据库名单控制。";

    var tbody = $("wl-tbody");
    tbody.innerHTML = "";
    var users = data.users || [];
    if (users.length === 0) {
      var trEmpty = document.createElement("tr");
      var tdEmpty = document.createElement("td");
      tdEmpty.colSpan = 5;
      tdEmpty.style.color = "var(--muted)";
      tdEmpty.textContent = "暂无记录";
      trEmpty.appendChild(tdEmpty);
      tbody.appendChild(trEmpty);
      return;
    }

    var typeMap = {
      2: { text: "白名单 (2)", cls: "badge-ok" },
      1: { text: "黑名单 (1)", cls: "badge-err" },
      0: { text: "普通 (0)", cls: "badge-muted" },
    };

    users.forEach(function (u) {
      var tr = document.createElement("tr");

      var tdUid = document.createElement("td");
      tdUid.className = "mono";
      tdUid.textContent = String(u.uid);

      var tdType = document.createElement("td");
      var badge = document.createElement("span");
      var info = typeMap[u.type] || { text: String(u.type), cls: "badge-muted" };
      badge.className = "badge " + info.cls;
      badge.textContent = info.text;
      tdType.appendChild(badge);

      var tdReason = document.createElement("td");
      tdReason.textContent = u.reason || "-";

      var tdTime = document.createElement("td");
      tdTime.className = "mono";
      tdTime.textContent = u.updated_at ? new Date(u.updated_at).toLocaleString() : "-";

      var tdOp = document.createElement("td");
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger";
      delBtn.textContent = "删除";
      delBtn.addEventListener("click", async function () {
        if (!confirm("确认删除 UID " + u.uid + " ？")) return;
        try {
          await apiFetch("/whitelist", { method: "POST", body: { action: "del", uid: u.uid } });
          showToast("已删除 UID " + u.uid);
          await loadWhitelist();
        } catch (err) {
          showToast("删除失败：" + err.message);
        }
      });
      tdOp.appendChild(delBtn);

      tr.append(tdUid, tdType, tdReason, tdTime, tdOp);
      tbody.appendChild(tr);
    });
  }

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      ["overview", "settings", "whitelist"].forEach(function (t) {
        $("tab-" + t).classList.toggle("hidden", t !== target);
      });
    });
  });

  $("login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    $("login-err").classList.add("hidden");
    try {
      await apiFetch("/auth", {
        method: "POST",
        body: { password: $("pwd-input").value },
      });
      $("pwd-input").value = "";
      showApp();
      await Promise.all([loadOverview(false), loadWhitelist()]);
    } catch (err) {
      $("login-err").textContent = err.message;
      $("login-err").classList.remove("hidden");
    }
  });

  $("btn-logout").addEventListener("click", async function () {
    try { await apiFetch("/auth", { method: "DELETE" }); } catch {}
    showLogin();
  });

  $("btn-refresh-all").addEventListener("click", async function () {
    try {
      await Promise.all([loadOverview(false), loadWhitelist()]);
      showToast("数据已刷新");
    } catch (err) {
      showToast("刷新失败：" + err.message);
    }
  });

  $("btn-refresh-zone").addEventListener("click", async function () {
    try {
      await loadOverview(false);
      showToast("出口 IP 信息已更新");
    } catch (err) {
      showToast("检测失败：" + err.message);
    }
  });

  $("btn-check-db").addEventListener("click", async function () {
    try {
      var res = await apiFetch("/init");
      showToast(res.mes || "数据库连接校验通过");
    } catch (err) {
      showToast("数据库连接失败：" + err.message);
    }
  });

  $("btn-clean-cache").addEventListener("click", async function () {
    if (!confirm("确认清空服务端全部播放缓存？")) return;
    try {
      var res = await apiFetch("/clean", { method: "POST" });
      showToast("缓存已清空（删除 " + (res.deleted ?? 0) + " 条，后端：" + (res.storage || "-") + "）");
    } catch (err) {
      showToast("清空失败：" + err.message);
    }
  });

  $("btn-save-settings").addEventListener("click", async function () {
    var regions = [];
    document.querySelectorAll('input[name="region"]:checked').forEach(function (cb) {
      regions.push(cb.value);
    });
    if (regions.length === 0) {
      showToast("至少需要选择一个锁区范围");
      return;
    }

    var payload = {
      block_region: regions,
      whitelist_enabled: $("cfg-whitelist_enabled").checked ? 1 : 0,
      blacklist_enabled: $("cfg-blacklist_enabled").checked ? 1 : 0,
      web_on: $("cfg-web_on").checked ? 1 : 0,
      pass_web_on_check: $("cfg-pass_web_on_check").checked ? 1 : 0,
      need_login: $("cfg-need_login").checked ? 1 : 0,
      whitelist_vip_enabled: $("cfg-whitelist_vip_enabled").checked ? 1 : 0,
      check_vip_enabled: $("cfg-check_vip_enabled").checked ? 1 : 0,
      try_unblock_CDN_speed_enabled: $("cfg-try_unblock_CDN_speed_enabled").checked ? 1 : 0,
      firestore_log_enabled: $("cfg-firestore_log_enabled").checked ? 1 : 0,
      public_blacklist_enabled: $("cfg-public_blacklist_enabled").checked ? 1 : 0,
      ver_min: Number($("cfg-ver_min").value || 0),
      allowed_uids: $("cfg-allowed_uids").value,
      block_bangumi: {
        ep: $("cfg-block-ep").value,
        cid: $("cfg-block-cid").value,
        avid: $("cfg-block-avid").value,
        bvid: $("cfg-block-bvid").value,
      },
    };

    try {
      var res = await apiFetch("/settings", { method: "POST", body: payload });
      populateSettingsForm(res.settings, res.persisted, true, res.overrides && res.overrides.updated_at);
      await loadWhitelist();
      showToast("设置已保存（持久化：" + res.persisted + "）");
    } catch (err) {
      showToast("保存失败：" + err.message);
    }
  });

  $("btn-reset-settings").addEventListener("click", async function () {
    if (!confirm("确认清除所有 WebUI 覆写并恢复环境变量默认值？")) return;
    try {
      var res = await apiFetch("/settings", { method: "DELETE" });
      populateSettingsForm(res.settings, res.persisted, false, null);
      await loadWhitelist();
      showToast("已恢复环境变量默认值");
    } catch (err) {
      showToast("重置失败：" + err.message);
    }
  });

  $("btn-check-uid").addEventListener("click", async function () {
    var uid = Number($("chk-uid").value || 0);
    if (!uid) { showToast("请输入有效数字 UID"); return; }
    try {
      var res = await apiFetch("/whitelist?action=check&uid=" + encodeURIComponent(uid));
      var d = (res.result && res.result.data) || {};
      $("chk-uid-result").textContent =
        "UID=" + uid +
        " | 白名单=" + (d.is_whitelist ? "是" : "否") +
        " | 黑名单=" + (d.is_blacklist ? "是" : "否") +
        " | status=" + d.status +
        " | 静态白名单生效=" + (res.static_whitelist_active ? "是" : "否");
    } catch (err) {
      showToast("查询失败：" + err.message);
    }
  });

  $("btn-wl-save").addEventListener("click", async function () {
    var uid = Number($("wl-uid").value || 0);
    if (!uid) { showToast("请输入有效数字 UID"); return; }
    try {
      await apiFetch("/whitelist", {
        method: "POST",
        body: {
          action: "set",
          uid: uid,
          type: Number($("wl-type").value),
          reason: $("wl-reason").value.trim(),
        },
      });
      $("wl-uid").value = "";
      $("wl-reason").value = "";
      showToast("已写入名单");
      await loadWhitelist();
    } catch (err) {
      showToast("写入失败：" + err.message);
    }
  });

  // Boot
  (async function boot() {
    try {
      var auth = await fetch(API_BASE + "/auth", { credentials: "same-origin" }).then(function (r) { return r.json(); });
      if (!auth.admin_configured) {
        showLogin("服务端未配置 ADMIN_SECRET 环境变量，无法登录管理台。");
        return;
      }
      if (auth.authenticated) {
        showApp();
        await Promise.all([loadOverview(false), loadWhitelist()]);
      } else {
        showLogin();
      }
    } catch (err) {
      showLogin("初始化失败：" + String(err));
    }
  })();
})();
</script>
</body>
</html>`;
};

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  setCacheHeaders(res, 0);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.status(200).send(renderAdminHtml());
}
