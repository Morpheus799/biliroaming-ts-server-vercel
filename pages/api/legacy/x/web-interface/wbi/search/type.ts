import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../src/_config";
import { getCookies } from "../../../../../../../src/utils/_bili";
import {
  buildUpstreamUrl,
  handleCorsPreflight,
} from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const { handled } = handleCorsPreflight(req, res);
  if (handled) return;

  const upstreamUrl = buildUpstreamUrl(
    env.api.main.web.search,
    "/x/web-interface/wbi/search/type",
    req.url
  );
  try {
    const cookieHeader =
      req.headers.cookie || (await getCookies()) || "";
    const response = await fetch(upstreamUrl, {
      method: req.method,
      headers: {
        "User-Agent": env.UA,
        Referer: "https://search.bilibili.com/",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
      },
    }).then((r) => r.json());

    env.logger
      .child({ action: "搜索(网页端WBI)", method: req.method, url: req.url })
      .info({ code: response?.code });
    res.json(response);
  } catch (err) {
    env.logger.error({
      action: "搜索(网页端WBI)异常",
      url: req.url,
      err: String(err),
    });
    res
      .status(502)
      .json({ code: -502, message: "Upstream WBI web search failed" });
  }
};

export default main;
