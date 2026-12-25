import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../src/_config";
import * as data_parse from "../../../../../../src/utils/player-data-handler/web";
import {
  handleCorsPreflight,
  setCacheHeaders,
} from "../../../../../../src/utils/_http";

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

    const result = await data_parse.main(
      req.url as string,
      req.cookies,
      typeof continue_execute[2] === "object" ? continue_execute[2] : undefined,
      req.headers.cookie
    );
    setCacheHeaders(res, 3600);
    res.json(result);
  } catch (err) {
    env.logger.error({
      action: "获取playurl(网页端)异常",
      url: req.url,
      err: String(err),
    });
    setCacheHeaders(res, 0);
    res
      .status(502)
      .json({ code: -502, message: "Upstream web playurl failed" });
  }
};

export default main;
