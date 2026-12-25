import qs from "qs";
import * as env from "../_config";
import * as db from "./_sstore";
import * as db_notion from "./notion-database/_db";
import * as blacklist from "./_blacklist";
import * as firestoreDb from "./_firestore";

const loggerc = env.logger.child({ action: "调用组件(_player)" });

/**
 * 检测是否为空Object `{}`
 */
export function isEmptyObject(obj: unknown) {
  return (
    Boolean(obj) &&
    typeof obj === "object" &&
    Object.getPrototypeOf(obj) === Object.prototype &&
    Object.keys(obj as object).length === 0
  );
}

export const addNewLog_firestore = async (data: {
  access_key: string;
  UID: number;
  vip_type: 0 | 1 | 2;
  url: string;
}) => {
  if (!env.db_firestore_enabled || !env.firestore_log_enabled) return;
  try {
    await firestoreDb.addLog(data);
  } catch (err) {
    loggerc.warn({ module: "写入Firestore日志失败", err: String(err) });
  }
};

export const addNewLog_bitio = async (data: {
  access_key: string;
  UID: number;
  vip_type: 0 | 1 | 2;
  url: string;
}) => {
  if (!env.db_bitio_enabled) return;
  try {
    await env.db_bitio_pool.query(
      "INSERT INTO log (access_key,uid,vip_type,url,visit_time) VALUES ($1,$2,$3,$4,$5)",
      [data.access_key, data.UID, data.vip_type, data.url, Date.now()]
    );
  } catch (err) {
    loggerc.warn({ module: "写入PostgreSQL日志失败", err: String(err) });
  }
};

export const addNewLog_notion = async (data: any) => {
  if (!env.db_NOTION_log) return;
  try {
    return await db_notion.update(
      env.db_NOTION_log,
      JSON.stringify({
        parent: { database_id: env.db_NOTION_log },
        properties: {
          access_key: {
            id: "title",
            type: "title",
            title: [
              {
                type: "text",
                text: { content: data.access_key },
                plain_text: data.access_key,
              },
            ],
          },
          UID: {
            number: data.UID,
          },
          vip_type: {
            number: data.vip_type,
          },
          url: {
            rich_text: [
              {
                type: "text",
                text: { content: data.url },
                plain_text: data.url,
              },
            ],
          },
          visit_time: {
            number: Date.now(),
          },
        },
      })
    );
  } catch (err) {
    loggerc.warn({ module: "写入Notion日志失败", err: String(err) });
  }
};

const normalizeUserInfo = (
  info?: { uid: number; vip_type: 0 | 1 | 2 } | string | null
): { uid: number; vip_type: 0 | 1 | 2 } => {
  if (!info) return { uid: 0, vip_type: 0 };
  if (typeof info === "string") {
    try {
      const parsed = JSON.parse(info);
      return {
        uid: Number(parsed?.uid || 0),
        vip_type: (Number(parsed?.vip_type || 0) as 0 | 1 | 2),
      };
    } catch {
      return { uid: 0, vip_type: 0 };
    }
  }
  return {
    uid: Number(info.uid || 0),
    vip_type: (Number(info.vip_type || 0) as 0 | 1 | 2),
  };
};

const readTierCache = async (
  cid: number,
  ep_id: number,
  needVip: boolean
): Promise<{ way: string; value: Record<string, unknown> | undefined }> => {
  const backend = env.getStorageBackend();
  if (backend === "firestore") {
    try {
      const value = await firestoreDb.getCache(cid, ep_id, needVip);
      return { way: "db_firestore", value };
    } catch (err) {
      loggerc.warn({ module: "Firestore读取缓存失败", err: String(err) });
      return { way: "db_firestore_err", value: undefined };
    }
  }
  if (backend === "postgresql") {
    try {
      let queryWhere = "";
      const params: number[] = [Math.floor(Date.now() / 1000)];
      if (cid && !ep_id) {
        params.push(cid);
        queryWhere = `cid = $2`;
      } else if (ep_id && !cid) {
        params.push(ep_id);
        queryWhere = `ep = $2`;
      } else {
        params.push(cid, ep_id);
        queryWhere = `(cid = $2 AND ep = $3)`;
      }
      const value = await env.db_bitio_pool
        .query(
          `SELECT (data) FROM cache WHERE exp >= $1 AND need_vip = ${needVip ? "true" : "false"} AND ${queryWhere} LIMIT 1`,
          params
        )
        .then((res) => res.rows[0]?.data || undefined);
      return { way: "db_pg", value };
    } catch (err) {
      loggerc.warn({ module: "PostgreSQL读取缓存失败", err: String(err) });
      return { way: "db_pg_err", value: undefined };
    }
  }
  if (backend === "local") {
    const key = `${needVip ? "c-vip" : "c"}-${cid}-${ep_id}`;
    const value = (await db.get({ key })) as
      | Record<string, unknown>
      | undefined;
    return { way: "db_local", value };
  }
  return { way: "none", value: undefined };
};

export const readCache = async (
  cid: number,
  ep_id: number,
  rawInfo?: { uid: number; vip_type: 0 | 1 | 2 } | string | null
) => {
  if (env.getStorageBackend() === "none") return undefined;
  const safeCid = Number.isFinite(cid) && cid > 0 ? Math.trunc(cid) : 0;
  const safeEp = Number.isFinite(ep_id) && ep_id > 0 ? Math.trunc(ep_id) : 0;
  if (!safeCid && !safeEp) return undefined;

  const info = normalizeUserInfo(rawInfo);
  const log = loggerc.child({ module: "读取缓存" });

  let canUseVip = info.vip_type !== 0;
  if (!canUseVip && env.whitelist_vip_enabled && info.uid > 0) {
    canUseVip = Boolean((await blacklist.main(info.uid)).data?.is_whitelist);
  }

  let cacheWay = "none";
  let result: Record<string, unknown> | undefined;

  if (canUseVip) {
    const vipRes = await readTierCache(safeCid, safeEp, true);
    cacheWay = vipRes.way;
    if (vipRes.value) result = vipRes.value;
  }

  if (!result) {
    const normalRes = await readTierCache(safeCid, safeEp, false);
    cacheWay = normalRes.way;
    if (normalRes.value) result = normalRes.value;
  }

  log.child({ cache_way: cacheWay, hit: Boolean(result) }).info({});
  return result;
};

export const addNewCache = async (
  url_data: string,
  res_data: { code?: number; has_paid?: unknown }
) => {
  const backend = env.getStorageBackend();
  if (backend === "none" || !res_data) return;

  const log = loggerc.child({ module: "添加缓存" });
  const needVip = Boolean(res_data.has_paid);
  const url = new URL(url_data, env.api.main.app.playurl);
  const data = qs.parse(url.search.slice(1));
  const cid = Number(data.cid) || 0;
  const epId = Number(data.ep_id) || 0;
  if (!cid && !epId) return;

  const resDataStr = env.try_unblock_CDN_speed_enabled
    ? JSON.stringify(res_data).replace(/bw=[^&]*/g, "bw=1280000")
    : JSON.stringify(res_data);

  const deadlineMatch = resDataStr.match(/deadline=(\d+)/);
  const fallbackDeadline = Math.floor((Date.now() + env.cache_time) / 1000);
  const deadline = deadlineMatch
    ? Number(deadlineMatch[1])
    : fallbackDeadline;

  if (backend === "firestore") {
    try {
      await firestoreDb.setCache(cid, epId, needVip, deadline, resDataStr);
    } catch (err) {
      log.warn({ cache_way: "db_firestore", err: String(err) });
      return;
    }
  } else if (backend === "postgresql") {
    try {
      await env.db_bitio_pool.query(
        "INSERT INTO cache (need_vip,exp,cid,ep,data) VALUES ($1,$2,$3,$4,$5)",
        [needVip, deadline, cid, epId, JSON.parse(resDataStr)]
      );
    } catch (err) {
      log.warn({ cache_way: "db_pg", err: String(err) });
      return;
    }
  } else if (backend === "local") {
    // deadline 为秒级时间戳，本地存储 maxAge 为毫秒差值
    const maxAgeMs = Math.max(60_000, deadline * 1000 - Date.now());
    const key = `${needVip ? "c-vip" : "c"}-${cid}-${epId}`;
    db.set(key, resDataStr, maxAgeMs);
  }

  log.info({ cache_way: backend, cid, epId, needVip, deadline });
};

export const delExpCache = async () => {
  const backend = env.getStorageBackend();
  const log = loggerc.child({ module: "删除缓存" });
  if (backend === "firestore") {
    const deleted = await firestoreDb.clearAllCache();
    log.info({ cache_way: "db_firestore", deleted });
    return deleted;
  }
  if (backend === "postgresql") {
    await env.db_bitio_pool.query("DELETE FROM cache WHERE exp <= $1", [
      Math.floor(Date.now() / 1000),
    ]);
    log.info({ cache_way: "db_pg" });
    return 0;
  }
  if (backend === "local") {
    db.clear();
    log.info({ cache_way: "db_local" });
    return 0;
  }
  return 0;
};
