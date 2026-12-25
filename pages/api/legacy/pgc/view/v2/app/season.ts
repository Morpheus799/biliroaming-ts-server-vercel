import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../src/_config";
import { buildUpstreamUrl } from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.main.app.season_info,
    "/pgc/view/v2/app/season",
    req.url
  );
  try {
    const response = await fetch(upstreamUrl, {
      method: req.method,
      headers: {
        "User-Agent": env.UA,
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
      },
    }).then((r) => r.json());

    env.logger
      .child({ action: "番剧详情(APP端)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "番剧详情(APP端)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream app season failed" });
  }
};

export default main;
