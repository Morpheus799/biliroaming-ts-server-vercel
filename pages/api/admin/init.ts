import type { NextApiRequest, NextApiResponse } from "next";
import {
  db_bitio_enabled,
  db_bitio_pool,
  db_firestore_enabled,
  firestore_database_id,
} from "../../../src/_config";
import * as firestoreDb from "../../../src/utils/_firestore";
import { verifyAdminSecret } from "../../../src/utils/_http";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!verifyAdminSecret(req, res)) return;

  if (db_firestore_enabled) {
    try {
      await firestoreDb.checkConnection();
      res.json({
        mes: "Firestore connection verified!",
        database_id: firestore_database_id,
      });
    } catch (err) {
      res.status(500).json({
        mes: "Firestore connection failed",
        error: String(err),
      });
    }
    return;
  }

  if (db_bitio_enabled === 0) {
    res.json({ mes: "未启用 Firestore 或 PostgreSQL 外部数据库" });
    return;
  }

  await db_bitio_pool
    .query(
      `CREATE TABLE IF NOT EXISTS blacklist(
      uid             BIGINT      PRIMARY KEY,
      type            SMALLINT    NOT NULL,
      reason          TEXT,
      ban_until       INT8
    )`
    )
    .catch((err) => console.error(err));
  await db_bitio_pool
    .query(
      `CREATE TABLE IF NOT EXISTS cache(
      cid             BIGINT,
      ep              BIGINT,
      need_vip        BOOLEAN     NOT NULL     DEFAULT false,
      exp             BIGINT      NOT NULL,
      data            JSON        NOT NULL
    )`
    )
    .catch((err) => console.error(err));
  await db_bitio_pool
    .query(
      `CREATE TABLE IF NOT EXISTS log(
      uid             BIGINT,
      vip_type        BIGINT,
      access_key      TEXT,
      url             TEXT,
      visit_time      BIGINT     NOT NULL
    )`
    )
    .catch((err) => console.error(err));
  res.json({ mes: "Postgresql Init Done!" });
}
