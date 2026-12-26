import crypto from "crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const timingSafeEqualStr = (a: string, b: string): boolean => {
  const ha = new Uint8Array(crypto.createHash("sha256").update(a, "utf8").digest());
  const hb = new Uint8Array(crypto.createHash("sha256").update(b, "utf8").digest());
  return crypto.timingSafeEqual(ha, hb);
};

const normalizePrefix = (raw?: string): string =>
  String(raw || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");

const isTruthyEnv = (raw?: string): boolean => {
  if (!raw) return false;
  const v = raw.trim().toLowerCase();
  return v === "1" || v === "true";
};

const notFoundResponse = () =>
  new NextResponse("Not Found", {
    status: 404,
    headers: { "cache-control": "no-store" },
  });

const forbiddenResponse = () =>
  NextResponse.json(
    { code: -403, message: "Forbidden" },
    {
      status: 403,
      headers: { "cache-control": "no-store" },
    }
  );

const INTERNAL_REWRITE_HEADER = "x-br-internal-rewrite";
const INTERNAL_REWRITE_TOKEN = crypto.randomBytes(24).toString("hex");

const rewriteTo = (req: NextRequest, destPath: string) => {
  const target = req.nextUrl.clone();
  target.protocol = "http:";
  target.pathname = destPath;
  const headers = new Headers(req.headers);
  headers.set(INTERNAL_REWRITE_HEADER, INTERNAL_REWRITE_TOKEN);
  return NextResponse.rewrite(target, {
    request: { headers },
  });
};

export function proxy(req: NextRequest) {
  // 0. 放行经由本进程 proxy 校验后发起的内部 rewrite
  if (req.headers.get(INTERNAL_REWRITE_HEADER) === INTERNAL_REWRITE_TOKEN) {
    return NextResponse.next();
  }
  // 1. 全站回源访问密钥鉴权（用于限定源站仅允许经由 Cloudflare Worker 等反代访问）
  const originAccessKey = String(process.env.ORIGIN_ACCESS_KEY || "").trim();
  if (originAccessKey.length > 0) {
    const provided = req.headers.get("x-origin-access-key") || "";
    if (!provided || !timingSafeEqualStr(provided, originAccessKey)) {
      return forbiddenResponse();
    }
  }

  // 2. 运行时路由前缀校验（ROUTE_PREFIX 留空则不改挂载；非空时所有未带前缀路径返回 404）
  const routePrefix = normalizePrefix(process.env.ROUTE_PREFIX);
  const pathname = req.nextUrl.pathname;
  let innerPath = pathname;

  if (routePrefix.length > 0) {
    const prefixSlash = `/${routePrefix}`;
    if (pathname !== prefixSlash && !pathname.startsWith(`${prefixSlash}/`)) {
      return notFoundResponse();
    }
    innerPath = pathname.slice(prefixSlash.length) || "/";
  }

  // 禁止外部直接探测内部 /api/legacy/* 路径
  if (innerPath === "/api/legacy" || innerPath.startsWith("/api/legacy/")) {
    return notFoundResponse();
  }

  // 3. 管理员 WebUI 与管理接口（支持 /<prefix>/admin、/<prefix>/api/admin 与 /<prefix>/api/admin/*）
  if (innerPath === "/api/admin/ui") {
    return routePrefix ? rewriteTo(req, "/api/admin/ui") : NextResponse.next();
  }
  if (
    innerPath === "/admin" ||
    innerPath === "/admin/" ||
    innerPath === "/api/admin" ||
    innerPath === "/api/admin/"
  ) {
    return rewriteTo(req, "/api/admin/ui");
  }
  if (innerPath.startsWith("/api/admin/")) {
    return routePrefix ? rewriteTo(req, innerPath) : NextResponse.next();
  }

  // 4. Bilibili 解析、搜索与推荐 API
  // 统一支持挂载在 /<prefix>/api/{pgc,x,intl}/* 以及无 /api 段的 /<prefix>/{pgc,x,intl}/*
  for (const seg of ["pgc", "x", "intl"] as const) {
    const apiSegPrefix = `/api/${seg}/`;
    if (innerPath.startsWith(apiSegPrefix)) {
      return rewriteTo(
        req,
        `/api/legacy/${seg}/${innerPath.slice(apiSegPrefix.length)}`
      );
    }
    const directSegPrefix = `/${seg}/`;
    if (innerPath.startsWith(directSegPrefix)) {
      return rewriteTo(
        req,
        `/api/legacy/${seg}/${innerPath.slice(directSegPrefix.length)}`
      );
    }
  }

  // 兼容 BiliRoaming gRPC 透传路径
  if (innerPath.startsWith("/api/bilibili.")) {
    return rewriteTo(req, innerPath.slice("/api".length));
  }
  if (innerPath.startsWith("/bilibili.")) {
    return routePrefix ? rewriteTo(req, innerPath) : NextResponse.next();
  }

  // 5. 公开信息与工具接口默认禁用（PUBLIC_DATA_ENABLED=0），所有数据统一在管理员 WebUI 查看
  const publicDataEnabled = isTruthyEnv(process.env.PUBLIC_DATA_ENABLED);
  if (!publicDataEnabled) {
    return notFoundResponse();
  }

  if (innerPath === "/api/server_info") {
    return rewriteTo(req, "/api/legacy/server_info");
  }
  if (innerPath === "/healthz" || innerPath === "/api/healthz") {
    return rewriteTo(req, "/api/healthz");
  }
  if (
    innerPath === "/" ||
    innerPath.startsWith("/api/users/") ||
    innerPath.startsWith("/api/tools/") ||
    innerPath.startsWith("/_next/")
  ) {
    return routePrefix ? rewriteTo(req, innerPath) : NextResponse.next();
  }

  return notFoundResponse();
}

export const config = {
  matcher: ["/:path*"],
};
