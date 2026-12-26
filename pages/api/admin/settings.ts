import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import { verifyAdminSecret } from "../../../src/utils/_http";
import {
  ensureRuntimeSettingsLoaded,
  getCurrentOverrides,
  resetRuntimeSettings,
  saveRuntimeSettings,
} from "../../../src/utils/_runtime_settings";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  if (req.method === "GET") {
    await ensureRuntimeSettingsLoaded(true);
    res.status(200).json({
      persisted: env.db_firestore_enabled ? "firestore" : "memory",
      settings: env.getEffectiveRuntimeSettings(),
      env_defaults: env.getEnvDefaultSettings(),
      overrides: getCurrentOverrides(),
    });
    return;
  }

  if (req.method === "POST") {
    const body =
      typeof req.body === "string"
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return null;
            }
          })()
        : req.body;

    if (!body || typeof body !== "object") {
      res.status(400).json({ code: -400, message: "Invalid JSON body" });
      return;
    }

    try {
      const result = await saveRuntimeSettings(body as Record<string, unknown>);
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({
        code: -500,
        message: "保存配置失败",
        error: String(err),
      });
    }
    return;
  }

  if (req.method === "DELETE") {
    try {
      const result = await resetRuntimeSettings();
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({
        code: -500,
        message: "重置配置失败",
        error: String(err),
      });
    }
    return;
  }

  res.status(405).json({ code: -405, message: "Method Not Allowed" });
}
