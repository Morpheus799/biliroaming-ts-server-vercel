import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../src/_config";
import {
  buildUpstreamUrl,
  handleCorsPreflight,
} from "../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const { handled } = handleCorsPreflight(req, res);
  if (handled) return;

  const upstreamUrl = buildUpstreamUrl(
    env.api.main.web.season_info,
    "/pgc/view/web/season",
    req.url
  );
  try {
    const response = await fetch(upstreamUrl, {
      method: req.method,
      headers: {
        "User-Agent": env.UA,
        Referer: "https://www.bilibili.com/",
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
      },
    }).then((r) => r.json());

    env.logger
      .child({ action: "番剧详情(网页端)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "番剧详情(网页端)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream web season failed" });
  }
};

export default main;
