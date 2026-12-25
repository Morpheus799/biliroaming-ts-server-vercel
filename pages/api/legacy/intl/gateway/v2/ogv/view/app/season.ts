import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../../../src/_config";
import { buildUpstreamUrl } from "../../../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.intl.season_info,
    "/intl/gateway/v2/ogv/view/app/season",
    req.url
  );
  try {
    const response = await fetch(upstreamUrl, {
      method: req.method,
    }).then((r) => r.json());

    env.logger
      .child({ action: "番剧详情(国际版)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "番剧详情(国际版)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream intl season failed" });
  }
};

export default main;
