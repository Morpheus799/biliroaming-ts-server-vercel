import { Firestore } from "@google-cloud/firestore";
import * as env from "../_config";

const CACHE_COLLECTION = "cache";
const BLACKLIST_COLLECTION = "blacklist";
const LOG_COLLECTION = "log";
const SETTINGS_COLLECTION = "settings";
const RUNTIME_SETTINGS_DOC = "runtime";

let firestoreInstance: Firestore | null = null;

export const getFirestore = (): Firestore => {
  if (!firestoreInstance) {
    firestoreInstance = new Firestore({
      databaseId: env.firestore_database_id,
    });
  }
  return firestoreInstance;
};

export type FirestoreUserRecord = {
  uid: number;
  type: 0 | 1 | 2;
  reason: string;
  ban_until: number;
  updated_at?: number;
};

const cacheDocId = (needVip: boolean, cid: number, epId: number): string =>
  `${needVip ? "vip" : "normal"}_${cid}_${epId}`;

const parseCacheDoc = (
  data: FirebaseFirestore.DocumentData | undefined,
  nowSec: number
): Record<string, unknown> | undefined => {
  if (!data) return undefined;
  if (typeof data.exp !== "number" || data.exp < nowSec) return undefined;
  if (typeof data.data_json === "string") {
    try {
      return JSON.parse(data.data_json);
    } catch {
      return undefined;
    }
  }
  if (data.data && typeof data.data === "object") {
    return data.data as Record<string, unknown>;
  }
  return undefined;
};

export const getCache = async (
  cid: number,
  epId: number,
  needVip: boolean
): Promise<Record<string, unknown> | undefined> => {
  const db = getFirestore();
  const nowSec = Math.floor(Date.now() / 1000);

  const exactSnap = await db
    .collection(CACHE_COLLECTION)
    .doc(cacheDocId(needVip, cid, epId))
    .get();
  if (exactSnap.exists) {
    const parsed = parseCacheDoc(exactSnap.data(), nowSec);
    if (parsed) return parsed;
  }

  // 单条件查询使用 Firestore 默认单字段索引，无需手工创建复合索引
  if (cid > 0 && epId === 0) {
    const snap = await db
      .collection(CACHE_COLLECTION)
      .where("cid", "==", cid)
      .limit(5)
      .get();
    for (const doc of snap.docs) {
      const docData = doc.data();
      if (Boolean(docData.need_vip) !== needVip) continue;
      const parsed = parseCacheDoc(docData, nowSec);
      if (parsed) return parsed;
    }
  } else if (epId > 0 && cid === 0) {
    const snap = await db
      .collection(CACHE_COLLECTION)
      .where("ep", "==", epId)
      .limit(5)
      .get();
    for (const doc of snap.docs) {
      const docData = doc.data();
      if (Boolean(docData.need_vip) !== needVip) continue;
      const parsed = parseCacheDoc(docData, nowSec);
      if (parsed) return parsed;
    }
  }

  return undefined;
};

export const setCache = async (
  cid: number,
  epId: number,
  needVip: boolean,
  exp: number,
  dataJson: string
): Promise<void> => {
  const db = getFirestore();
  await db
    .collection(CACHE_COLLECTION)
    .doc(cacheDocId(needVip, cid, epId))
    .set({
      cid,
      ep: epId,
      need_vip: needVip,
      exp,
      data_json: dataJson,
      updated_at: Date.now(),
    });
};

export const clearAllCache = async (): Promise<number> => {
  const db = getFirestore();
  let deleted = 0;
  while (true) {
    const snap = await db.collection(CACHE_COLLECTION).limit(400).get();
    if (snap.empty) break;
    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();
    deleted += snap.size;
  }
  return deleted;
};

export const getUser = async (
  uid: number
): Promise<FirestoreUserRecord | null> => {
  const db = getFirestore();
  const ref = db.collection(BLACKLIST_COLLECTION).doc(String(uid));
  const snap = await ref.get();
  if (!snap.exists) return null;
  const data = snap.data() as FirestoreUserRecord;
  if (data.type === 1 && data.ban_until > 0 && data.ban_until <= Date.now()) {
    await ref.delete().catch(() => undefined);
    return null;
  }
  return {
    uid: Number(data.uid ?? uid),
    type: (Number(data.type ?? 0) as 0 | 1 | 2),
    reason: String(data.reason || ""),
    ban_until: Number(data.ban_until || 0),
    updated_at: data.updated_at,
  };
};

export const setUser = async (
  uid: number,
  type: 0 | 1 | 2 = 0,
  reason = "",
  banUntil = 0
): Promise<void> => {
  const db = getFirestore();
  await db.collection(BLACKLIST_COLLECTION).doc(String(uid)).set({
    uid,
    type,
    reason,
    ban_until: banUntil,
    updated_at: Date.now(),
  });
};

export const deleteUser = async (uid: number): Promise<void> => {
  const db = getFirestore();
  await db.collection(BLACKLIST_COLLECTION).doc(String(uid)).delete();
};

export const listUsers = async (
  limit = 100
): Promise<FirestoreUserRecord[]> => {
  const db = getFirestore();
  const snap = await db.collection(BLACKLIST_COLLECTION).limit(limit).get();
  return snap.docs.map((doc) => {
    const data = doc.data();
    return {
      uid: Number(data.uid ?? doc.id),
      type: Number(data.type ?? 0) as 0 | 1 | 2,
      reason: String(data.reason || ""),
      ban_until: Number(data.ban_until || 0),
      updated_at: data.updated_at,
    };
  });
};

export const addLog = async (data: {
  access_key: string;
  UID: number;
  vip_type: 0 | 1 | 2;
  url: string;
}): Promise<void> => {
  if (!env.firestore_log_enabled) return;
  const db = getFirestore();
  await db.collection(LOG_COLLECTION).add({
    uid: data.UID,
    vip_type: data.vip_type,
    url: data.url,
    visit_time: Date.now(),
  });
};

export const checkConnection = async (): Promise<void> => {
  const db = getFirestore();
  await db.collection(BLACKLIST_COLLECTION).limit(1).get();
};

export const getRuntimeSettings =
  async (): Promise<env.RuntimeSettingsOverrides | null> => {
    const db = getFirestore();
    const snap = await db
      .collection(SETTINGS_COLLECTION)
      .doc(RUNTIME_SETTINGS_DOC)
      .get();
    if (!snap.exists) return null;
    return (snap.data() || null) as env.RuntimeSettingsOverrides | null;
  };

export const setRuntimeSettings = async (
  data: env.RuntimeSettingsOverrides
): Promise<void> => {
  const db = getFirestore();
  await db
    .collection(SETTINGS_COLLECTION)
    .doc(RUNTIME_SETTINGS_DOC)
    .set({
      ...data,
      updated_at: Date.now(),
    });
};

export const deleteRuntimeSettings = async (): Promise<void> => {
  const db = getFirestore();
  await db
    .collection(SETTINGS_COLLECTION)
    .doc(RUNTIME_SETTINGS_DOC)
    .delete();
};
