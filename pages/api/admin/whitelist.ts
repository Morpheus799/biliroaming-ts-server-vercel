import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import * as firestoreDb from "../../../src/utils/_firestore";
import * as blacklist from "../../../src/utils/_blacklist";
import { verifyAdminSecret } from "../../../src/utils/_http";
import { ensureRuntimeSettingsLoaded } from "../../../src/utils/_runtime_settings";

// 管理接口：支持 GET 查询参数与 POST JSON 两种方式管理 Firestore / PostgreSQL 黑白名单及单 UID 状态查询
// action: list | check | set | del
// type: 0=普通用户, 1=黑名单, 2=白名单
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;
  await ensureRuntimeSettingsLoaded();

  const body =
    req.method === "POST"
      ? typeof req.body === "string"
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return {};
            }
          })()
        : req.body || {}
      : {};

  const action = String(body.action ?? req.query.action ?? "list");
  const uid = Number(body.uid ?? req.query.uid ?? 0);
  const type = Number(body.type ?? req.query.type ?? 2) as 0 | 1 | 2;
  const reason = String(body.reason ?? req.query.reason ?? "");
  const banUntil = Number(body.ban_until ?? req.query.ban_until ?? 0);

  if (action === "check") {
    if (!Number.isInteger(uid) || uid <= 0) {
      res.status(400).json({ mes: "Invalid uid" });
      return;
    }
    const result = await blacklist.main(uid);
    res.json({
      uid,
      static_whitelist_active: env.allowed_uids.length > 0,
      in_static_whitelist: env.allowed_uids.includes(uid),
      result,
    });
    return;
  }

  if (env.db_firestore_enabled) {
    try {
      if (action === "list") {
        const users = await firestoreDb.listUsers(200);
        res.json({
          storage: "firestore",
          count: users.length,
          static_allowed_uids: env.allowed_uids,
          users,
        });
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
        res.json({ ok: true, mes: "Updated user in Firestore", uid, type, reason });
        return;
      }
      if (action === "del" || action === "delete") {
        await firestoreDb.deleteUser(uid);
        res.json({ ok: true, mes: "Deleted user from Firestore", uid });
        return;
      }
      res.status(400).json({ mes: "Unsupported action (use list, check, set, del)" });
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
        res.json({ ok: true, mes: "Updated user in PostgreSQL", uid, type, reason });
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
    storage: env.getStorageBackend(),
    count: 0,
    static_allowed_uids: env.allowed_uids,
    users: [],
    mes: "No external DB enabled. Manage ALLOWED_UIDS in runtime settings or enable Firestore.",
  });
}
