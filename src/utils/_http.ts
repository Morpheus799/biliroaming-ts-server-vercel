import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../_config";
import { isAdminRequestAuthenticated } from "./_admin_auth";

const BILI_ORIGIN_REGEX = /^https?:\/\/([a-z0-9-]+\.)?bilibili\.com$/i;

export const extractQuery = (reqUrl?: string): string => {
  if (!reqUrl) return "";
  const idx = reqUrl.indexOf("?");
  return idx >= 0 ? reqUrl.slice(idx + 1) : "";
};

export const buildUpstreamUrl = (
  base: string,
  path: string,
  reqUrl?: string
): string => {
  const query = extractQuery(reqUrl);
  return `${base}${path}${query ? `?${query}` : ""}`;
};

export const applyBiliCors = (
  req: NextApiRequest,
  res: NextApiResponse
): 0 | 1 => {
  let passWebOnCheck: 0 | 1 = 0;
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  res.setHeader("Access-Control-Allow-Credentials", "true");
  if (origin && BILI_ORIGIN_REGEX.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    passWebOnCheck = 1;
  } else if (
    env.pass_web_on_check &&
    typeof referer === "string" &&
    referer.startsWith("https://www.bilibili.com")
  ) {
    passWebOnCheck = 1;
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, x-from-biliroaming, build"
  );
  return passWebOnCheck;
};

export const handleCorsPreflight = (
  req: NextApiRequest,
  res: NextApiResponse
): { handled: boolean; passWebOnCheck: 0 | 1 } => {
  const passWebOnCheck = applyBiliCors(req, res);
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return { handled: true, passWebOnCheck };
  }
  return { handled: false, passWebOnCheck };
};

export const setCacheHeaders = (
  res: NextApiResponse,
  seconds: number
): void => {
  if (seconds <= 0) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("CDN-Cache-Control", "no-store");
    res.setHeader("Cloudflare-CDN-Cache-Control", "no-store");
    res.setHeader("Vercel-CDN-Cache-Control", "no-store");
    return;
  }
  res.setHeader(
    "Cache-Control",
    `max-age=${seconds}, s-maxage=${seconds}, stale-while-revalidate=${seconds}`
  );
  res.setHeader("CDN-Cache-Control", `max-age=${seconds}`);
  res.setHeader("Cloudflare-CDN-Cache-Control", `max-age=${seconds}`);
  res.setHeader("Vercel-CDN-Cache-Control", `max-age=${seconds}`);
};

export const verifyAdminSecret = (
  req: NextApiRequest,
  res: NextApiResponse
): boolean => {
  setCacheHeaders(res, 0);
  if (!env.local_cache_secret) {
    res.status(503).json({
      code: -503,
      mes: "Admin secret is not configured. Set ADMIN_SECRET or local_cache_secret.",
    });
    return false;
  }
  if (!isAdminRequestAuthenticated(req)) {
    res.status(401).json({ code: -401, mes: "Unauthorized" });
    return false;
  }
  return true;
};

export const guardPublicDataEnabled = (res: NextApiResponse): boolean => {
  if (!env.public_data_enabled) {
    setCacheHeaders(res, 0);
    res.status(404).send("Not Found");
    return false;
  }
  return true;
};

export const proxyPgcPublicGet = async (
  req: NextApiRequest,
  res: NextApiResponse,
  upstreamPath: string,
  actionLabel: string,
  cacheSeconds = 300,
  referer = "https://www.bilibili.com/"
): Promise<void> => {
  const { handled } = handleCorsPreflight(req, res);
  if (handled) return;

  const upstreamUrl = buildUpstreamUrl(
    env.api.main.web.season_info,
    upstreamPath,
    req.url
  );
  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        "User-Agent": env.UA,
        Referer: referer,
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
      },
    });
    const text = await upstreamRes.text();
    setCacheHeaders(res, req.headers.cookie ? 0 : cacheSeconds);
    res
      .status(upstreamRes.status)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .send(text);
  } catch (err) {
    env.logger.error({
      action: `${actionLabel}异常`,
      url: req.url,
      err: String(err),
    });
    setCacheHeaders(res, 0);
    res.status(502).json({ code: -502, message: `Upstream ${upstreamPath} failed` });
  }
};
