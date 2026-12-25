import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../src/_config";
import { buildUpstreamUrl } from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.intl.playurl,
    "/intl/gateway/v2/ogv/playurl",
    req.url
  );
  try {
    // 保持默认 UA，避免浏览器 UA 触发 biliintl 返回 HTML 错误页
    const upstream = await fetch(upstreamUrl, {
      method: req.method,
    }).then((r) => r.text());

    res
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .send(upstream);
  } catch (err) {
    env.logger.error({
      action: "获取playurl(国际版)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream intl playurl failed" });
  }
};

export default main;
