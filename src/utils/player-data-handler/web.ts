import qs from "qs";
import * as env from "../../_config";
import * as blacklist from "../_blacklist";
import * as bili from "../_bili";
import * as playerUtil from "../_player";
import { buildUpstreamUrl } from "../_http";
import { ensureRuntimeSettingsLoaded } from "../_runtime_settings";

export type UserInfo = {
  uid: number;
  vip_type: 0 | 1 | 2;
};

const checkBlackList = async (uid: number): Promise<[boolean, number]> => {
  const blacklist_data = await blacklist.main(uid);
  if (blacklist_data.code !== 0) return [false, 3];
  if (env.whitelist_enabled) {
    if (blacklist_data.data.is_whitelist) return [true, 0];
    return [false, 5];
  }
  if (env.blacklist_enabled && blacklist_data.data.is_blacklist) {
    return [false, 4];
  }
  return [true, 0];
};

const resolveWebUserInfo = async (
  accessKey: string | undefined,
  cookies: Record<string, string> | undefined
): Promise<UserInfo | null> => {
  if (accessKey) {
    const info = await bili.access_key2info(accessKey).catch(() => null);
    if (info && info.uid > 0) return info;
  }
  if (cookies?.SESSDATA) {
    const info = await bili
      .cookies2info({ SESSDATA: cookies.SESSDATA })
      .catch(() => null);
    if (info && info.uid > 0) return info;
  }
  return null;
};

/**
 * Web 端 playurl / season 中间件
 */
export const middleware = async (
  url_data: string,
  cookies: Record<string, string> | undefined,
  PassWebOnCheck: 0 | 1,
  method?: string
): Promise<[boolean, number, (UserInfo | string)?]> => {
  await ensureRuntimeSettingsLoaded();
  const log = env.logger.child({
    action: "获取playurl(网页端)",
    method: method || "unknown",
    url: url_data,
  });

  if (!env.web_on && PassWebOnCheck === 0) return [false, 1];

  const url = new URL(url_data, env.api.main.web.playurl);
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
  const accessKey =
    (data.access_key as string | undefined) || cookies?.access_key;

  if (!requireIdentity && !accessKey && !cookies?.SESSDATA) {
    return [true, 0, { uid: 0, vip_type: 0 }];
  }

  const info = await resolveWebUserInfo(accessKey, cookies);
  if (!info) {
    if (requireIdentity) return [false, 6];
    return [true, 0, { uid: 0, vip_type: 0 }];
  }

  const log_data = {
    access_key: accessKey || "",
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

  const checked_res = await checkBlackList(info.uid);
  return [checked_res[0], checked_res[1], info];
};

export const main = async (
  url_data: string,
  cookies: Record<string, string> | undefined,
  info_cache?: UserInfo,
  rawCookieHeader?: string
) => {
  const url = new URL(url_data, env.api.main.web.playurl);
  const data = qs.parse(url.search.slice(1));
  const accessKey =
    (data.access_key as string | undefined) || cookies?.access_key;
  const hasLogin = Boolean(accessKey || cookies?.SESSDATA);

  if (hasLogin) {
    const info =
      info_cache ||
      (await resolveWebUserInfo(accessKey, cookies)) || {
        uid: 0,
        vip_type: 0 as 0 | 1 | 2,
      };
    const rCache = await playerUtil.readCache(
      Number(data.cid),
      Number(data.ep_id),
      info
    );
    if (rCache) return { code: 0, message: "success", result: rCache };

    let upstreamUrl = buildUpstreamUrl(
      env.api.main.web.playurl,
      "/pgc/player/web/playurl",
      url_data
    );
    if (!data.access_key && accessKey) {
      upstreamUrl += `&access_key=${encodeURIComponent(accessKey)}`;
    }
    const headers: Record<string, string> = {
      "User-Agent": env.UA,
      Referer: "https://www.bilibili.com/",
    };
    if (rawCookieHeader) headers.cookie = rawCookieHeader;

    const res = (await fetch(upstreamUrl, { headers }).then((r) =>
      r.json()
    )) as { code: number; result?: object };
    if (res.code === 0 && res.result) {
      await playerUtil.addNewCache(url_data, res.result);
    }
    return env.try_unblock_CDN_speed_enabled
      ? JSON.parse(JSON.stringify(res).replace(/bw=[^&]*/g, "bw=1280000"))
      : res;
  }

  const rCache = await playerUtil.readCache(
    Number(data.cid),
    Number(data.ep_id),
    { uid: 0, vip_type: 0 }
  );
  if (rCache) return { code: 0, message: "success", result: rCache };

  const guestCookies = (await bili.getCookies()) || "";
  const upstreamUrl = buildUpstreamUrl(
    env.api.main.web.playurl,
    "/pgc/player/web/playurl",
    url_data
  );
  const res = (await fetch(upstreamUrl, {
    headers: {
      "User-Agent": env.UA,
      Referer: "https://www.bilibili.com/",
      ...(guestCookies ? { cookie: guestCookies } : {}),
    },
  }).then((r) => r.json())) as { code: number; result?: object };

  if (res.code === 0 && res.result) {
    await playerUtil.addNewCache(url_data, res.result);
  }
  return env.try_unblock_CDN_speed_enabled
    ? JSON.parse(JSON.stringify(res).replace(/bw=[^&]*/g, "bw=1280000"))
    : res;
};
