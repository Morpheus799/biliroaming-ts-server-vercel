import type { NextApiRequest, NextApiResponse } from "next";
import * as env from "../../../src/_config";
import * as firestoreDb from "../../../src/utils/_firestore";
import { verifyAdminSecret } from "../../../src/utils/_http";
import {
  ensureRuntimeSettingsLoaded,
  getCurrentOverrides,
} from "../../../src/utils/_runtime_settings";

const BILI_ZONE_URL = "https://api.bilibili.com/x/web-interface/zone";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  await ensureRuntimeSettingsLoaded(true);

  const skipZone = req.query.skip_zone === "1";

  let zone: Record<string, unknown> | null = null;
  let zoneError = "";
  if (!skipZone) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const r = await fetch(BILI_ZONE_URL, {
        ...env.fetch_config_UA,
        signal: controller.signal,
      });
      clearTimeout(timer);
      const j = (await r.json()) as { code?: number; data?: Record<string, unknown> };
      if (j && j.code === 0 && j.data) {
        zone = j.data;
      } else {
        zoneError = `Bilibili zone code=${j?.code ?? "unknown"}`;
      }
    } catch (err) {
      zoneError = String(err);
    }
  }

  let firestoreConnected: boolean | null = null;
  let firestoreError = "";
  if (env.db_firestore_enabled) {
    try {
      await firestoreDb.checkConnection();
      firestoreConnected = true;
    } catch (err) {
      firestoreConnected = false;
      firestoreError = String(err);
    }
  }

  const overrides = getCurrentOverrides();
  const settings = env.getEffectiveRuntimeSettings();

  res.status(200).json({
    server: {
      status: "ok",
      version: env.version,
      storage_backend: env.getStorageBackend(),
      firestore_database_id: env.db_firestore_enabled
        ? env.firestore_database_id
        : "",
      firestore_connected: firestoreConnected,
      firestore_error: firestoreError,
      route_prefix: env.route_prefix,
      api_mount_path: env.route_prefix ? `/${env.route_prefix}/api` : "/",
      admin_ui_path: env.route_prefix ? `/${env.route_prefix}/admin` : "/admin",
      origin_access_key_enabled: Boolean(env.origin_access_key),
      public_data_enabled: Boolean(env.public_data_enabled),
      uptime_sec: Math.floor(process.uptime()),
      node_version: process.version,
    },
    zone,
    zone_error: zoneError,
    settings,
    env_defaults: env.getEnvDefaultSettings(),
    has_overrides: Boolean(overrides),
    overrides_updated_at: overrides?.updated_at || null,
  });
}
