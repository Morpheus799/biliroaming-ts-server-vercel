import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import { guardPublicDataEnabled, setCacheHeaders } from "../../../src/utils/_http";

const api = "https://api.bilibili.com";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  if (!guardPublicDataEnabled(res)) return;
  setCacheHeaders(res, 0);
  env.logger
    .child({ action: "获取服务器IP", method: req.method, url: req.url })
    .info({});
  try {
    const zone = await fetch(
      api + "/x/web-interface/zone",
      env.fetch_config_UA
    ).then((r) => r.json());
    res.json({
      ...zone,
      server: {
        version: env.version,
        block_region: env.block_region,
        storage_backend: env.getStorageBackend(),
        whitelist_enabled: Boolean(env.whitelist_enabled),
        static_whitelist_count: env.allowed_uids.length,
        web_on: Boolean(env.web_on),
      },
    });
  } catch (err) {
    env.logger.error({ action: "获取服务器IP异常", err: String(err) });
    res.status(502).json({ code: -502, message: "Upstream zone check failed" });
  }
};

export default main;
