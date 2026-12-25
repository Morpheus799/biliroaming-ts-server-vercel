import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../../../../src/_config";
import * as data_parse from "../../../../../../src/utils/player-data-handler/app";
import { setCacheHeaders } from "../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  try {
    const continue_execute = await data_parse.middleware(
      req.url as string,
      req.headers,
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
      typeof continue_execute[2] === "object" ? continue_execute[2] : undefined
    );
    setCacheHeaders(res, 3600);
    res.json(result);
  } catch (err) {
    env.logger.error({
      action: "获取playurl(APP端)异常",
      url: req.url,
      err: String(err),
    });
    setCacheHeaders(res, 0);
    res
      .status(502)
      .json({ code: -502, message: "Upstream app playurl failed" });
  }
};

export default main;
