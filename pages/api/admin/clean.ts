import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import * as playerUtil from "../../../src/utils/_player";
import { verifyAdminSecret } from "../../../src/utils/_http";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  try {
    const deleted = await playerUtil.delExpCache();
    res.json({
      mes: "Clean Cache Done!",
      storage: env.getStorageBackend(),
      deleted,
    });
  } catch (err) {
    res.status(500).json({
      mes: "Clean Cache Failed",
      error: String(err),
    });
  }
}
