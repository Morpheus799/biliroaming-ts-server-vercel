import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import * as firestoreDb from "../../../src/utils/_firestore";
import * as blacklist from "../../../src/utils/_blacklist";
import { verifyAdminSecret } from "../../../src/utils/_http";

// 管理接口：通过 ?s=<secret>&action=list|set|del&uid=<UID>&type=2&reason=self 管理 Firestore / PostgreSQL 黑白名单
// type: 0=普通用户, 1=黑名单, 2=白名单
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  const action = String(req.query.action || "list");
  const uid = Number(req.query.uid || 0);
  const type = Number(req.query.type ?? 2) as 0 | 1 | 2;
  const reason = String(req.query.reason || "");
  const banUntil = Number(req.query.ban_until || 0);

  if (env.db_firestore_enabled) {
    try {
      if (action === "list") {
        const users = await firestoreDb.listUsers(200);
        res.json({ storage: "firestore", count: users.length, users });
        return;
      }
      if (!Number.isInteger(uid) || uid <= 0) {
        res.status(400).json({ mes: "Invalid uid" });
        return;
      }
      if (action === "set" || action === "add") {
        if (![0, 1, 2].includes(type)) {
          res.status(400).json({ mes: "type must be 0, 1, or 2" });
          return;
        }
        await firestoreDb.setUser(uid, type, reason, banUntil);
        res.json({ mes: "Updated user in Firestore", uid, type, reason });
        return;
      }
      if (action === "del" || action === "delete") {
        await firestoreDb.deleteUser(uid);
        res.json({ mes: "Deleted user from Firestore", uid });
        return;
      }
      res.status(400).json({ mes: "Unsupported action (use list, set, del)" });
      return;
    } catch (err) {
      res.status(500).json({ mes: "Firestore operation failed", error: String(err) });
      return;
    }
  }

  if (env.db_bitio_enabled) {
    try {
      if (!Number.isInteger(uid) || uid <= 0) {
        res.status(400).json({ mes: "Invalid uid" });
        return;
      }
      if (action === "set" || action === "add") {
        await blacklist.addNewUser(uid, type, reason, banUntil);
        res.json({ mes: "Updated user in PostgreSQL", uid, type, reason });
        return;
      }
      res.status(400).json({ mes: "Only set/add is supported for PostgreSQL here" });
      return;
    } catch (err) {
      res.status(500).json({ mes: "PostgreSQL operation failed", error: String(err) });
      return;
    }
  }

  res.json({
    mes: "No external DB enabled. Configure FIRESTORE_ENABLED=1 or ALLOWED_UIDS env var.",
    allowed_uids: env.allowed_uids,
  });
}
