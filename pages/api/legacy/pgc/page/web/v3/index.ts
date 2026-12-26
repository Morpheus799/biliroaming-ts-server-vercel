import type { NextApiRequest, NextApiResponse } from "next";
import { proxyPgcPublicGet } from "../../../../../../../src/utils/_http";

const main = async (req: NextApiRequest, res: NextApiResponse) => {
  await proxyPgcPublicGet(
    req,
    res,
    "/pgc/page/web/v3",
    "番剧频道页(网页端)",
    300,
    "https://www.bilibili.com/anime/"
  );
};

export default main;
