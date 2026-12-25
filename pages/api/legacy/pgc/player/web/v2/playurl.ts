import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../../src/_config";
import * as data_parse from "../../../../../../../src/utils/player-data-handler/web";
import {
  buildUpstreamUrl,
  handleCorsPreflight,
  setCacheHeaders,
} from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  const { handled, passWebOnCheck } = handleCorsPreflight(req, res);
  if (handled) return;

  try {
    const continue_execute = await data_parse.middleware(
      req.url as string,
      req.cookies,
      passWebOnCheck,
      req.method
    );
    if (continue_execute[0] === false) {
      setCacheHeaders(res, 30);
      res.json(
        env.block(
          continue_execute[1],
          typeof continue_execute[2] === "string" ? continue_execute[2] : ""
        )
      );
      return;
    }

    const upstreamUrl = buildUpstreamUrl(
      env.api.main.web.playurl,
      "/pgc/player/web/v2/playurl",
      req.url
    );
    const upstream = await fetch(upstreamUrl, {
      headers: {
        "User-Agent": env.UA,
        Referer: "https://www.bilibili.com/",
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
      },
    }).then((r) => r.text());

    setCacheHeaders(res, 600);
    res
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .send(upstream);
  } catch (err) {
    env.logger.error({
      action: "获取playurl(网页端v2)异常",
      url: req.url,
      err: String(err),
    });
    setCacheHeaders(res, 0);
    res
      .status(502)
      .json({ code: -502, message: "Upstream web v2 playurl failed" });
  }
};

export default main;
