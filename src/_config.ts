//=============================类型定义区(不用改)=================================
export type io = 0 | 1;
export type _block_bangumi = {
  ss?: number[];
  ep?: number[];
  cid?: number[];
  avid?: number[];
  bvid?: string[];
};
export type RegionCode = "cn" | "hk" | "tw" | "th";
export type _block_region = RegionCode[];

export type RuntimeSettingsSnapshot = {
  block_region: _block_region;
  whitelist_enabled: io;
  blacklist_enabled: io;
  whitelist_vip_enabled: io;
  check_vip_enabled: io;
  web_on: io;
  pass_web_on_check: io;
  need_login: io;
  ver_min: number;
  try_unblock_CDN_speed_enabled: io;
  firestore_log_enabled: io;
  public_blacklist_enabled: io;
  allowed_uids: number[];
  block_bangumi: _block_bangumi;
};

export type RuntimeSettingsOverrides = Partial<RuntimeSettingsSnapshot> & {
  updated_at?: number;
};

export const normalizeRoutePrefix = (raw?: string): string =>
  String(raw || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");

const parseEnvFlag = (key: string, defaultValue: io): io => {
  const raw = process.env[key];
  if (raw === undefined || raw === "") return defaultValue;
  return raw === "1" || raw.toLowerCase() === "true" ? 1 : 0;
};

const parseEnvNumber = (key: string, defaultValue: number): number => {
  const raw = process.env[key];
  if (raw === undefined || raw === "") return defaultValue;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : defaultValue;
};

const parseRegionList = (
  key: string,
  defaultValue: _block_region
): _block_region => {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  const valid = new Set<RegionCode>(["cn", "hk", "tw", "th"]);
  const parsed = raw
    .split(",")
    .map((item) => item.trim().toLowerCase() as RegionCode)
    .filter((item) => valid.has(item));
  return parsed.length > 0 ? parsed : defaultValue;
};

const parseUidList = (key: string): number[] => {
  const raw = process.env[key];
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((uid) => Number.isInteger(uid) && uid > 0);
};

export const route_prefix: string = normalizeRoutePrefix(
  process.env.ROUTE_PREFIX
);
export const origin_access_key: string = String(
  process.env.ORIGIN_ACCESS_KEY || ""
).trim();
export const public_data_enabled: io = parseEnvFlag("PUBLIC_DATA_ENABLED", 0);
//=============================================================================

//==============================API区(不用改)====================================
//main 为 主站API(大陆+港澳台) ;intl 为 海外版API(东南亚)
export const api = {
  main: {
    web: {
      playurl: "https://api.bilibili.com",
      search: "https://api.bilibili.com",
      season_info: "https://api.bilibili.com",
      user_info: "https://api.bilibili.com",
      third_login: "https://passport.bilibili.com",
    },
    app: {
      playurl: "https://api.bilibili.com",
      search: "https://app.bilibili.com",
      season_info: "https://api.bilibili.com",
      user_info: "https://app.bilibili.com",
    },
  },
  intl: {
    playurl: "https://app.biliintl.com",
    subtitle: "https://app.biliintl.com",
    search: "https://app.biliintl.com",
    season_info: "https://app.biliintl.com",
  },
  grpc: {
    web: {
      playurl: "https://app.bilibili.com",
    },
    app: {
      playurl: "https://grpc.biliapi.net",
      subtitle: "https://app.bilibili.com",
    },
  },
};
//OAuth用API
export const api_oauth = {
  main: "https://passport.bilibili.com/x/passport-login/oauth2/refresh_token",
  intl: "https://passport.biliintl.com/x/intl/passport-login/oauth2/refresh_token",
};
//调用API所用UA
export const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const fetch_config_UA = { headers: { "User-Agent": UA } };
//==============================================================================

//===========================替换搜索(默认关闭)===================================
export const search_inject_enabled: io = parseEnvFlag(
  "SEARCH_INJECT_ENABLED",
  0
);
export const fs_title: string = '功能测试 <em class="keyword">xrz</em>';
export const fs_cover: string =
  "https://i0.hdslb.com/bfs/face/046974d6dde4af386f7eb4f231b84ec08bad693b.jpg";
export const fs_uri: string = "https://xrz.cool";
export const fs_style: string = "标签1 | 测试";
export const fs_label: string = "标签2 | test";
export const fs_desc: string = "这是一个公告哦！";
export const fs_rating: number = 10;
export const fs_vote: number = 1;
export const fs_watch_button_title: string = "立即观看";
export const fs_watch_button_link: string = "https://cn.bing.com";
export const fs_follow_button_title: string = "别点";
export const fs_unfollow_button_title: string = "谢邀";
export const fs_badges: string = "公告";
export const fs_selection_style: "grid" | "horizontal" = "horizontal";
export const fs_episodes_app: Array<Record<string, unknown>> = [];
export const fs_episodes_web: Array<Record<string, unknown>> = [];
//============================================================

//===========================小工具============================
//尝试解除下载速度限制(替换下载链接中bw=1280000)
export let try_unblock_CDN_speed_enabled: io = parseEnvFlag(
  "TRY_UNBLOCK_CDN_SPEED",
  0
);
//============================================================

//===========================数据库============================
//支持优先级：Google Cloud Firestore > PostgreSQL > 本地缓存
//缓存时间 单位：毫秒（默认15分钟），仅当上游 playurl 不含 deadline 时生效
export const cache_time = parseEnvNumber("CACHE_TIME_MS", 1000 * 60 * 15);

//Google Cloud Firestore 配置（Cloud Run 同区域通过默认服务账号自动鉴权）
export const db_firestore_enabled: io = parseEnvFlag("FIRESTORE_ENABLED", 0);
export const firestore_database_id: string =
  process.env.FIRESTORE_DATABASE_ID || "(default)";
export let firestore_log_enabled: io = parseEnvFlag(
  "FIRESTORE_LOG_ENABLED",
  0
);

//本地模式开关（未启用 Firestore 与 PostgreSQL 时生效）
export const db_local_enabled: io = parseEnvFlag("DB_LOCAL_ENABLED", 1);
//管理接口密钥（通过环境变量 local_cache_secret 或 ADMIN_SECRET 配置）
export const local_cache_secret =
  process.env.local_cache_secret || process.env.ADMIN_SECRET || "";

//PostgreSQL配置(需Read/Write权限)
import { Pool } from "@neondatabase/serverless";
export const db_bitio_enabled: io = parseEnvFlag("POSTGRES_ENABLED", 0);
const connectionString =
  process.env.POSTGRES_URL || process.env.db_bitio_pool || "";
let pgPool: Pool | null = null;
export const getPgPool = (): Pool => {
  if (!pgPool) {
    if (!connectionString) {
      throw new Error("POSTGRES_URL or db_bitio_pool is not configured");
    }
    pgPool = new Pool({ connectionString, ssl: true });
  }
  return pgPool;
};
//保留原导出兼容旧调用
export const db_bitio_pool = {
  query: (text: string, values?: unknown[]) => getPgPool().query(text, values),
};

//NOTION数据库配置
export const NOTION_KEY = process.env.NOTION_KEY || "";
export const db_NOTION_blacklist = process.env.NOTION_db_blacklist || "";
export const db_NOTION_log = process.env.NOTION_db_log || "";

export const getStorageBackend = ():
  | "firestore"
  | "postgresql"
  | "local"
  | "none" => {
  if (db_firestore_enabled) return "firestore";
  if (db_bitio_enabled) return "postgresql";
  if (db_local_enabled) return "local";
  return "none";
};
//============================================================

//======================黑白名单设置============================
//黑名单模式 1-开 0-关
export let blacklist_enabled: io = parseEnvFlag("BLACKLIST_ENABLED", 1);
//白名单模式 1-开 0-关（如配置了 ALLOWED_UIDS 且未显式关闭，也可在环境变量中设 WHITELIST_ENABLED=1）
export let whitelist_enabled: io = parseEnvFlag("WHITELIST_ENABLED", 0);
//环境变量静态白名单（逗号分隔的 Bilibili UID，例如 "123456,789012"）
export let allowed_uids: number[] = parseUidList("ALLOWED_UIDS");
//验证vip与视频要求 1-开 0-关
export let check_vip_enabled: io = parseEnvFlag("CHECK_VIP_ENABLED", 1);
//白名单调用vip access_key 1-开 0-关
export let whitelist_vip_enabled: io = parseEnvFlag(
  "WHITELIST_VIP_ENABLED",
  0
);
//============================================================

//===================获取公共黑白名单============================
//原公共黑名单源 black.qimo.ink 已失效，默认关闭
export let public_blacklist_enabled: io = parseEnvFlag(
  "PUBLIC_BLACKLIST_ENABLED",
  0
);
export const public_blacklist: string =
  process.env.PUBLIC_BLACKLIST_URL || "https://black.qimo.ink/api/users/";
//============================================================

//=====================限制API调用=============================
//要求登录 1-开 0-关
export let need_login: io = parseEnvFlag("NEED_LOGIN", 0);
//允许WEB版使用 1-开 0-关
export let web_on: io = parseEnvFlag("WEB_ON", 1);
//允许Referer为 https://www.bilibili.com 的请求而无需打开web_on 1-开 0-关
export let pass_web_on_check: io = parseEnvFlag("PASS_WEB_ON_CHECK", 1);
//限制哔哩漫游最低版本，0-不限制（避免拦截 1.7.0 及各衍生分支）
export let ver_min: number = parseEnvNumber("VER_MIN", 0);
//限制播放特定番剧/视频
export let block_bangumi: _block_bangumi = {
  ss: [],
  ep: [],
  cid: [],
  avid: [],
  bvid: [],
};
//默认锁区配置为台湾（可通过 BLOCK_REGION 环境变量覆盖）
export let block_region: _block_region = parseRegionList("BLOCK_REGION", [
  "tw",
]);

const envDefaultRuntimeSettings: RuntimeSettingsSnapshot = {
  block_region: [...block_region],
  whitelist_enabled,
  blacklist_enabled,
  whitelist_vip_enabled,
  check_vip_enabled,
  web_on,
  pass_web_on_check,
  need_login,
  ver_min,
  try_unblock_CDN_speed_enabled,
  firestore_log_enabled,
  public_blacklist_enabled,
  allowed_uids: [...allowed_uids],
  block_bangumi: {
    ss: [],
    ep: [],
    cid: [],
    avid: [],
    bvid: [],
  },
};

export const getEnvDefaultSettings = (): RuntimeSettingsSnapshot => ({
  ...envDefaultRuntimeSettings,
  block_region: [...envDefaultRuntimeSettings.block_region],
  allowed_uids: [...envDefaultRuntimeSettings.allowed_uids],
  block_bangumi: {
    ss: [...(envDefaultRuntimeSettings.block_bangumi.ss || [])],
    ep: [...(envDefaultRuntimeSettings.block_bangumi.ep || [])],
    cid: [...(envDefaultRuntimeSettings.block_bangumi.cid || [])],
    avid: [...(envDefaultRuntimeSettings.block_bangumi.avid || [])],
    bvid: [...(envDefaultRuntimeSettings.block_bangumi.bvid || [])],
  },
});

export const getEffectiveRuntimeSettings = (): RuntimeSettingsSnapshot => ({
  block_region: [...block_region],
  whitelist_enabled,
  blacklist_enabled,
  whitelist_vip_enabled,
  check_vip_enabled,
  web_on,
  pass_web_on_check,
  need_login,
  ver_min,
  try_unblock_CDN_speed_enabled,
  firestore_log_enabled,
  public_blacklist_enabled,
  allowed_uids: [...allowed_uids],
  block_bangumi: {
    ss: [...(block_bangumi.ss || [])],
    ep: [...(block_bangumi.ep || [])],
    cid: [...(block_bangumi.cid || [])],
    avid: [...(block_bangumi.avid || [])],
    bvid: [...(block_bangumi.bvid || [])],
  },
});

export const applyRuntimeSettings = (
  overrides: RuntimeSettingsOverrides | null
): void => {
  const base = getEnvDefaultSettings();
  const o = overrides || {};
  block_region =
    Array.isArray(o.block_region) && o.block_region.length > 0
      ? [...o.block_region]
      : base.block_region;
  whitelist_enabled = o.whitelist_enabled ?? base.whitelist_enabled;
  blacklist_enabled = o.blacklist_enabled ?? base.blacklist_enabled;
  whitelist_vip_enabled = o.whitelist_vip_enabled ?? base.whitelist_vip_enabled;
  check_vip_enabled = o.check_vip_enabled ?? base.check_vip_enabled;
  web_on = o.web_on ?? base.web_on;
  pass_web_on_check = o.pass_web_on_check ?? base.pass_web_on_check;
  need_login = o.need_login ?? base.need_login;
  ver_min = typeof o.ver_min === "number" ? o.ver_min : base.ver_min;
  try_unblock_CDN_speed_enabled =
    o.try_unblock_CDN_speed_enabled ?? base.try_unblock_CDN_speed_enabled;
  firestore_log_enabled = o.firestore_log_enabled ?? base.firestore_log_enabled;
  public_blacklist_enabled =
    o.public_blacklist_enabled ?? base.public_blacklist_enabled;
  allowed_uids = Array.isArray(o.allowed_uids)
    ? [...o.allowed_uids]
    : base.allowed_uids;
  block_bangumi = o.block_bangumi
    ? {
        ss: [...(o.block_bangumi.ss || [])],
        ep: [...(o.block_bangumi.ep || [])],
        cid: [...(o.block_bangumi.cid || [])],
        avid: [...(o.block_bangumi.avid || [])],
        bvid: [...(o.block_bangumi.bvid || [])],
      }
    : base.block_bangumi;
};
//============================================================

//=====================获取非官方泰区字幕========================
export const th_subtitle_api: string = process.env.TH_SUBTITLE_API || "";
//============================================================

//===================封锁类型(不用改)===========================
export enum block_type {
  "web_on已关闭，请使用BiliRoaming" = 1,
  "BiliRoaming版本过低，请更新",
  "黑/白名单数据获取错误，请稍后再试",
  "宁已进入黑名单，请不要再传播漫游(别问封到什么时候)",
  "白名单模式已启用，您未在白名单中",
  "已设置登录可用，请登录",
  "缺少参数",
  "当前番剧/视频在黑名单中，拒绝解析！",
}
export const block = (code: number, mes?: string) => {
  return {
    code: -412,
    message: `${
      block_type[code] +
      (code === 2 ? `至${ver_min}(版本号)以上` : "") +
      (mes ? `(${mes})` : "") +
      "(请等待1min再试)"
    }[E=${code}]`,
  };
};
//============================================================

//===================信息展示(不用改)===========================
import pkg from "../package.json";
export const version = `${pkg.version}[${
  (
    process.env.K_REVISION ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.CF_PAGES_COMMIT_SHA
  )?.slice(0, 12) || "local"
}]`;
//============================================================

//===================日志函数(不用改)===========================
import pino from "pino";
export const logger = pino();
//============================================================
