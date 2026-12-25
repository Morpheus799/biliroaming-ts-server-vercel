import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../../src/_config";
import { buildUpstreamUrl } from "../../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const upstreamUrl = buildUpstreamUrl(
    env.api.intl.search,
    "/intl/gateway/v2/app/search/type",
    req.url
  );
  try {
    // 国际版接口使用默认 fetch UA，避免浏览器 UA 触发 HTML 错误页
    const response = await fetch(upstreamUrl, {
      method: req.method,
    }).then((r) => r.json());

    env.logger
      .child({ action: "搜索(国际版)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "搜索(国际版)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream intl search failed" });
  }
};

export default main;
