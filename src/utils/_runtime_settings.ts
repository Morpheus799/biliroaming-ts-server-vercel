import * as env from "../_config";
import * as firestoreDb from "./_firestore";

const SETTINGS_TTL_MS = 30_000;
const VALID_REGIONS = new Set<env.RegionCode>(["cn", "hk", "tw", "th"]);

let lastLoadedAt = 0;
let currentOverrides: env.RuntimeSettingsOverrides | null = null;
let inflightLoad: Promise<void> | null = null;

const parseFlag = (v: unknown): env.io | undefined => {
  if (v === undefined || v === null) return undefined;
  if (v === 1 || v === true || v === "1" || v === "true") return 1;
  if (v === 0 || v === false || v === "0" || v === "false") return 0;
  return undefined;
};

const parseIntArray = (v: unknown): number[] | undefined => {
  if (v === undefined || v === null) return undefined;
  const rawList = Array.isArray(v)
    ? v
    : typeof v === "string"
      ? v.split(/[\s,]+/)
      : [];
  const dedup = new Set<number>();
  for (const item of rawList) {
    const n = Number(String(item).trim());
    if (Number.isInteger(n) && n > 0) dedup.add(n);
  }
  return Array.from(dedup);
};

const parseStrArray = (v: unknown): string[] | undefined => {
  if (v === undefined || v === null) return undefined;
  const rawList = Array.isArray(v)
    ? v
    : typeof v === "string"
      ? v.split(/[\s,]+/)
      : [];
  const dedup = new Set<string>();
  for (const item of rawList) {
    const s = String(item).trim();
    if (s) dedup.add(s);
  }
  return Array.from(dedup);
};

export const sanitizeSettingsPatch = (
  raw: Record<string, unknown>
): env.RuntimeSettingsOverrides => {
  const out: env.RuntimeSettingsOverrides = {};

  if (Array.isArray(raw.block_region)) {
    const regions = raw.block_region
      .map((r) => String(r).trim().toLowerCase() as env.RegionCode)
      .filter((r) => VALID_REGIONS.has(r));
    if (regions.length > 0) out.block_region = Array.from(new Set(regions));
  }

  const flagKeys = [
    "whitelist_enabled",
    "blacklist_enabled",
    "whitelist_vip_enabled",
    "check_vip_enabled",
    "web_on",
    "pass_web_on_check",
    "need_login",
    "try_unblock_CDN_speed_enabled",
    "firestore_log_enabled",
    "public_blacklist_enabled",
  ] as const;

  for (const k of flagKeys) {
    const parsed = parseFlag(raw[k]);
    if (parsed !== undefined) {
      out[k] = parsed;
    }
  }

  if (raw.ver_min !== undefined && raw.ver_min !== null) {
    const n = Number(raw.ver_min);
    if (Number.isFinite(n) && n >= 0) {
      out.ver_min = Math.trunc(n);
    }
  }

  if (raw.allowed_uids !== undefined) {
    const list = parseIntArray(raw.allowed_uids);
    if (list !== undefined) out.allowed_uids = list;
  }

  if (raw.block_bangumi && typeof raw.block_bangumi === "object") {
    const bb = raw.block_bangumi as Record<string, unknown>;
    out.block_bangumi = {
      ss: parseIntArray(bb.ss) ?? [],
      ep: parseIntArray(bb.ep) ?? [],
      cid: parseIntArray(bb.cid) ?? [],
      avid: parseIntArray(bb.avid) ?? [],
      bvid: parseStrArray(bb.bvid) ?? [],
    };
  }

  return out;
};

export const ensureRuntimeSettingsLoaded = async (
  force = false
): Promise<void> => {
  if (!env.db_firestore_enabled) return;
  const now = Date.now();
  if (!force && lastLoadedAt > 0 && now - lastLoadedAt < SETTINGS_TTL_MS) {
    return;
  }
  if (inflightLoad) {
    await inflightLoad;
    return;
  }

  inflightLoad = (async () => {
    try {
      const doc = await firestoreDb.getRuntimeSettings();
      currentOverrides = doc ? sanitizeSettingsPatch(doc as Record<string, unknown>) : null;
      if (currentOverrides && doc?.updated_at) {
        currentOverrides.updated_at = Number(doc.updated_at);
      }
      env.applyRuntimeSettings(currentOverrides);
      lastLoadedAt = Date.now();
    } catch (err) {
      env.logger.warn({
        action: "加载Firestore运行时配置失败(沿用当前配置)",
        err: String(err),
      });
    } finally {
      inflightLoad = null;
    }
  })();

  await inflightLoad;
};

export const getCurrentOverrides = (): env.RuntimeSettingsOverrides | null =>
  currentOverrides ? { ...currentOverrides } : null;

export const saveRuntimeSettings = async (
  rawPatch: Record<string, unknown>
): Promise<{
  persisted: "firestore" | "memory";
  settings: env.RuntimeSettingsSnapshot;
  overrides: env.RuntimeSettingsOverrides;
}> => {
  await ensureRuntimeSettingsLoaded(false);
  const sanitized = sanitizeSettingsPatch(rawPatch);
  const merged: env.RuntimeSettingsOverrides = {
    ...(currentOverrides || {}),
    ...sanitized,
    updated_at: Date.now(),
  };

  let persisted: "firestore" | "memory" = "memory";
  if (env.db_firestore_enabled) {
    await firestoreDb.setRuntimeSettings(merged);
    persisted = "firestore";
  }

  currentOverrides = merged;
  lastLoadedAt = Date.now();
  env.applyRuntimeSettings(currentOverrides);

  return {
    persisted,
    settings: env.getEffectiveRuntimeSettings(),
    overrides: { ...merged },
  };
};

export const resetRuntimeSettings = async (): Promise<{
  persisted: "firestore" | "memory";
  settings: env.RuntimeSettingsSnapshot;
}> => {
  let persisted: "firestore" | "memory" = "memory";
  if (env.db_firestore_enabled) {
    await firestoreDb.deleteRuntimeSettings();
    persisted = "firestore";
  }

  currentOverrides = null;
  lastLoadedAt = Date.now();
  env.applyRuntimeSettings(null);

  return {
    persisted,
    settings: env.getEffectiveRuntimeSettings(),
  };
};
