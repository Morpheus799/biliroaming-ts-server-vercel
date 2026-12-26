import * as env from "../_config";
import * as blacklist_notion from "./notion-database/_blacklist";
import * as firestoreDb from "./_firestore";
import { ensureRuntimeSettingsLoaded } from "./_runtime_settings";

export type BlacklistResult = {
  code: number;
  message: string;
  data: {
    uid: number;
    is_blacklist: boolean;
    is_whitelist: boolean;
    status: number;
    ban_until: number;
  };
};

const defaultAllowResult = (
  uid: number,
  message = ""
): BlacklistResult => ({
  code: 0,
  message,
  data: {
    uid,
    is_blacklist: false,
    is_whitelist: false,
    status: 0,
    ban_until: 0,
  },
});

const fetchPublicBlacklistSafe = async (
  uid: number
): Promise<BlacklistResult | null> => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(env.public_blacklist + uid, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as Partial<BlacklistResult>;
    if (json && json.code === 0 && json.data) {
      return {
        code: 0,
        message: json.message || "",
        data: {
          uid,
          is_blacklist: Boolean(json.data.is_blacklist),
          is_whitelist: Boolean(json.data.is_whitelist),
          status: Number(json.data.status || 0),
          ban_until: Number(json.data.ban_until || 0),
        },
      };
    }
    return null;
  } catch (err) {
    env.logger.warn({
      action: "公共黑名单查询失败(已容错降级)",
      uid,
      err: String(err),
    });
    return null;
  }
};

export const addNewUser = async (
  UID: number,
  type: 0 | 1 | 2 = 0,
  reason = "",
  ban_until = 0
) => {
  if (env.db_firestore_enabled) {
    await firestoreDb.setUser(UID, type, reason, ban_until);
    return;
  }
  const res = await env.db_bitio_pool.query(
    "INSERT INTO blacklist (uid,type,reason,ban_until) VALUES ($1,$2,$3,$4) ON CONFLICT (uid) DO UPDATE SET type = EXCLUDED.type, reason = EXCLUDED.reason, ban_until = EXCLUDED.ban_until",
    [UID, type, reason, ban_until]
  );
  return res;
};

export const format_bitio = async (UID: number) => {
  const data = await env.db_bitio_pool
    .query("SELECT * FROM blacklist WHERE uid = $1", [UID])
    .then((res) => res.rows[0]);
  if (data) {
    if (data.type == 1 && Number(data.ban_until) > 0 && Number(data.ban_until) <= Date.now()) {
      await env.db_bitio_pool.query(
        "DELETE FROM blacklist WHERE uid = $1 AND type = 1",
        [UID]
      );
      return {
        code: 400,
        message: "Expired ban removed",
      };
    }
    return {
      code: 0,
      message: "",
      data: {
        uid: Number(data.uid),
        is_blacklist: data.type == 1,
        is_whitelist: data.type == 2,
        status: Number(data.type),
        ban_until: Number(data.ban_until),
      },
    };
  }
  return {
    code: 400,
    message: "Invalid UID",
  };
};

export const main = async (UID: number): Promise<BlacklistResult> => {
  await ensureRuntimeSettingsLoaded();
  const uidNum = Number(UID);

  // 1. 优先检查环境变量静态白名单（零外部依赖，Cloud Run 缩容不丢失）
  if (env.allowed_uids.length > 0) {
    const allowed = env.allowed_uids.includes(uidNum);
    return {
      code: 0,
      message: "",
      data: {
        uid: uidNum,
        is_blacklist: false,
        is_whitelist: allowed,
        status: allowed ? 2 : 0,
        ban_until: 0,
      },
    };
  }

  // 2. Google Cloud Firestore 后端
  if (env.db_firestore_enabled) {
    try {
      const record = await firestoreDb.getUser(uidNum);
      if (record) {
        return {
          code: 0,
          message: "",
          data: {
            uid: record.uid,
            is_blacklist: record.type === 1,
            is_whitelist: record.type === 2,
            status: record.type,
            ban_until: record.ban_until,
          },
        };
      }
      if (/^[1-9]\d*$/.test(String(uidNum)) && env.public_blacklist_enabled) {
        const pub = await fetchPublicBlacklistSafe(uidNum);
        if (pub) {
          await firestoreDb
            .setUser(
              uidNum,
              pub.data.status as 0 | 1 | 2,
              pub.data.is_blacklist ? "本用户已进入公共黑名单" : "",
              pub.data.ban_until
            )
            .catch(() => undefined);
          return pub;
        }
      }
      return defaultAllowResult(uidNum);
    } catch (err) {
      env.logger.error({
        action: "Firestore黑白名单查询异常",
        uid: uidNum,
        err: String(err),
      });
      return {
        code: 500,
        message: "Firestore query error",
        data: {
          uid: uidNum,
          is_blacklist: false,
          is_whitelist: false,
          status: 0,
          ban_until: 0,
        },
      };
    }
  }

  // 3. 未启用任何外部数据库时
  if (!env.db_NOTION_blacklist && !env.db_bitio_enabled) {
    if (env.public_blacklist_enabled) {
      const pub = await fetchPublicBlacklistSafe(uidNum);
      if (pub) return pub;
    }
    return defaultAllowResult(uidNum, "未启用黑名单数据库");
  }

  // 4. Notion 后端
  if (env.db_NOTION_blacklist) {
    try {
      const res_notion = await blacklist_notion.main(uidNum);
      if (res_notion && res_notion.code === 0) return res_notion;
    } catch (err) {
      env.logger.warn({
        action: "Notion黑名单查询异常",
        uid: uidNum,
        err: String(err),
      });
    }
  }

  // 5. PostgreSQL 后端
  if (env.db_bitio_enabled) {
    try {
      const res = await format_bitio(uidNum);
      if (res.code === 0 && res.data) return res as BlacklistResult;
      if (/^[1-9]\d*$/.test(String(uidNum))) {
        if (env.public_blacklist_enabled) {
          const pub = await fetchPublicBlacklistSafe(uidNum);
          if (pub) {
            await addNewUser(
              uidNum,
              pub.data.status as 0 | 1 | 2,
              pub.data.is_blacklist ? "本用户已进入公共黑名单" : "",
              pub.data.ban_until
            ).catch(() => undefined);
            return pub;
          }
        }
        await addNewUser(uidNum).catch(() => undefined);
        return defaultAllowResult(uidNum);
      }
    } catch (err) {
      env.logger.error({
        action: "PostgreSQL黑白名单查询异常",
        uid: uidNum,
        err: String(err),
      });
      return {
        code: 500,
        message: "PostgreSQL query error",
        data: {
          uid: uidNum,
          is_blacklist: false,
          is_whitelist: false,
          status: 0,
          ban_until: 0,
        },
      };
    }
  }

  return defaultAllowResult(uidNum);
};
