import type { NextApiRequest, NextApiResponse } from "next";
import { proxyPgcPublicGet } from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  await proxyPgcPublicGet(
    req,
    res,
    "/pgc/page/web/v3/feed",
    "番剧频道推荐流(网页端)",
    180,
    "https://www.bilibili.com/anime/"
  );
};

export default main;
