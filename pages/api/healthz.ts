import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../src/_config";
import { setCacheHeaders } from "../../src/utils/_http";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  setCacheHeaders(res, 0);
  res.status(200).json({
    status: "ok",
    version: env.version,
    region: env.block_region,
    storage: env.getStorageBackend(),
  });
}
