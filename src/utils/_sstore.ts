import ss from "@beetcb/sstore";

export async function isExpired(key: string) {
  try {
    const item = await ss.get(key);
    if (!item) return false;
    return Boolean(item.timestamp && item.timestamp < Date.now());
  } catch {
    return false;
  }
}

export async function get({
  key,
  ignoreMaxAge = false,
}: {
  key: string;
  ignoreMaxAge?: boolean;
}): Promise<string | Object | undefined> {
  try {
    if (ignoreMaxAge !== true && (await isExpired(key))) {
      ss.del(key);
      return undefined;
    }
    const item = await ss.get(key);
    return item && item.data ? JSON.parse(item.data) : undefined;
  } catch {
    return undefined;
  }
}

export function set(key: string, val: string, maxAgeMs = 0) {
  try {
    const ssset = ss.set(key, { timestamp: Date.now() + maxAgeMs, data: val });
    ss.close();
    return ssset;
  } catch {
    return undefined;
  }
}

export function del(key: string) {
  try {
    ss.del(key);
  } catch {
    return;
  }
}

export function clear() {
  try {
    ss.clear();
  } catch {
    return;
  }
}
