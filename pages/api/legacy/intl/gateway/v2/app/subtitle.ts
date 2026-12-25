import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../src/_config";
import { buildUpstreamUrl } from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.intl.subtitle,
    "/intl/gateway/v2/app/subtitle",
    req.url
  );
  try {
    const response = await fetch(upstreamUrl, {
      method: req.method,
    }).then((r) => r.json());

    env.logger
      .child({ action: "字幕获取(国际版)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "字幕获取(国际版)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream intl subtitle failed" });
  }
};

export default main;
