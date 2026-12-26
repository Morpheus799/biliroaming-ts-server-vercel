import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import {
  buildAdminSessionCookie,
  buildClearAdminSessionCookie,
  createAdminSessionToken,
  isAdminRequestAuthenticated,
  timingSafeEqualStr,
} from "../../../src/utils/_admin_auth";
import { setCacheHeaders } from "../../../src/utils/_http";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  setCacheHeaders(res, 0);

  if (req.method === "GET") {
    const authenticated = isAdminRequestAuthenticated(req);
    res.status(200).json({
      authenticated,
      admin_configured: Boolean(env.local_cache_secret),
      ...(authenticated ? { route_prefix: env.route_prefix } : {}),
    });
    return;
  }

  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", buildClearAdminSessionCookie(req));
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === "POST") {
    if (!env.local_cache_secret) {
      res.status(503).json({
        code: -503,
        message: "ADMIN_SECRET is not configured on the server.",
      });
      return;
    }

    const body =
      typeof req.body === "string"
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return {};
            }
          })()
        : req.body || {};

    const password = String(body.password || "");
    if (!password || !timingSafeEqualStr(password, env.local_cache_secret)) {
      res.status(401).json({ code: -401, message: "密码错误" });
      return;
    }

    const token = createAdminSessionToken(env.local_cache_secret);
    res.setHeader("Set-Cookie", buildAdminSessionCookie(req, token));
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ code: -405, message: "Method Not Allowed" });
}
