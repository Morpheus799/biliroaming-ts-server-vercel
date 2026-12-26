import type { NextApiRequest, NextApiResponse } from "next";
import { proxyPgcPublicGet } from "../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  await proxyPgcPublicGet(
    req,
    res,
    "/pgc/season/index/condition",
    "番剧索引条件(网页端)",
    600,
    "https://www.bilibili.com/anime/index/"
  );
};

export default main;
