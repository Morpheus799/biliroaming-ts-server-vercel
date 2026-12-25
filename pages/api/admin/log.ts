import type { NextApiRequest, NextApiResponse } from "next";
import fs from "fs";
import { createHash } from "crypto";
import { verifyAdminSecret } from "../../../src/utils/_http";

const confPath = `/tmp/conf/${createHash("md5")
  .update("conf.json", "utf8")
  .digest("hex")}`;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  if (!fs.existsSync("/tmp/conf")) {
    fs.mkdirSync("/tmp/conf", { recursive: true });
  }
  if (!fs.existsSync(confPath)) {
    fs.writeFileSync(confPath, "{}");
  }
  const hotConf = JSON.parse(fs.readFileSync(confPath, "utf8") || "{}");
  res.json(hotConf);
}
