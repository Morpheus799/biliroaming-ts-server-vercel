import qs from "qs";
import * as env from "../../_config";
import * as blacklist from "../_blacklist";
import * as bili from "../_bili";
import * as playerUtil from "../_player";
import { buildUpstreamUrl } from "../_http";
import { ensureRuntimeSettingsLoaded } from "../_runtime_settings";
import { IncomingHttpHeaders } from "http";

export type UserInfo = {
  uid: number;
  vip_type: 0 | 1 | 2;
};

const fetchDataFromBiliAndCache = async (url_data: string) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.main.app.playurl,
    "/pgc/player/api/playurl",
    url_data
  );
  const res = (await fetch(upstreamUrl, env.fetch_config_UA).then((r) =>
    r.json()
  )) as { code: number; has_paid?: unknown };
  if (res.code === 0) await playerUtil.addNewCache(url_data, res);
  return env.try_unblock_CDN_speed_enabled
    ? JSON.parse(JSON.stringify(res).replace(/bw=[^&]*/g, "bw=1280000"))
    : res;
};

/**
 * APP 端 playurl 中间件
 * 返回 [allow, blockCode, payload]
 */
export const middleware = async (
  url_data: string,
  headers: IncomingHttpHeaders,
  method?: string
): Promise<[boolean, number, (UserInfo | string)?]> => {
  await ensureRuntimeSettingsLoaded();
  const log = env.logger.child({
    action: "获取playurl(APP端)",
    method: method || "unknown",
    url: url_data,
  });

  if (!headers["x-from-biliroaming"] && env.web_on === 0) return [false, 1];
  const buildHeader = Number(headers["build"]);
  if (
    env.ver_min !== 0 &&
    Number.isFinite(buildHeader) &&
    env.ver_min > buildHeader
  ) {
    return [false, 2];
  }

  const url = new URL(url_data, env.api.main.app.playurl);
  if (!url.search) return [false, 7];
  const data = qs.parse(url.search.slice(1));

  if (data.ep_id && env.block_bangumi.ep?.includes(Number(data.ep_id)))
    return [false, 8, "ep_id" + data.ep_id];
  if (data.cid && env.block_bangumi.cid?.includes(Number(data.cid)))
    return [false, 8, "cid" + data.cid];
  if (data.avid && env.block_bangumi.avid?.includes(Number(data.avid)))
    return [false, 8, "avid" + data.avid];
  if (data.bvid && env.block_bangumi.bvid?.includes(data.bvid as string))
    return [false, 8, "bvid" + data.bvid];

  const requireIdentity =
    env.need_login === 1 || env.whitelist_enabled === 1;

  if (!data.access_key) {
    if (requireIdentity) return [false, 6];
    return [true, 0, { uid: 0, vip_type: 0 }];
  }

  const info: UserInfo = await bili
    .access_keyParams2info(url.search)
    .catch(() => ({ uid: 0, vip_type: 0 as 0 | 1 | 2 }));

  if (info.uid === 0) {
    if (requireIdentity) return [false, 6];
    return [true, 0, info];
  }

  const log_data = {
    access_key: data.access_key as string,
    UID: info.uid,
    vip_type: info.vip_type,
    url: url_data,
  };
  log.info({ uid: info.uid, vip_type: info.vip_type });
  await Promise.all([
    playerUtil.addNewLog_firestore(log_data),
    playerUtil.addNewLog_bitio(log_data),
    playerUtil.addNewLog_notion(log_data),
  ]);

  const blacklist_data = await blacklist.main(info.uid);
  if (blacklist_data.code !== 0) return [false, 3];
  if (env.whitelist_enabled) {
    if (blacklist_data.data.is_whitelist) return [true, 0, info];
    return [false, 5];
  }
  if (env.blacklist_enabled && blacklist_data.data.is_blacklist) {
    return [false, 4];
  }
  return [true, 0, info];
};

export const main = async (url_data: string, info_cache?: UserInfo) => {
  const url = new URL(url_data, env.api.main.app.playurl);
  const data = qs.parse(url.search.slice(1));
  const info =
    info_cache ||
    (data.access_key
      ? await bili
          .access_keyParams2info(url.search)
          .catch(() => ({ uid: 0, vip_type: 0 as 0 | 1 | 2 }))
      : { uid: 0, vip_type: 0 as 0 | 1 | 2 });

  if ((env.need_login || env.whitelist_enabled) && info.uid === 0) {
    return env.block(6);
  }
  const rCache = await playerUtil.readCache(
    Number(data.cid),
    Number(data.ep_id),
    info
  );
  if (rCache) return rCache;
  return fetchDataFromBiliAndCache(url_data);
};
