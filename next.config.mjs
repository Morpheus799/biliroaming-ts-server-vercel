// @ts-check

const cache_control = (/** @type {number} */ time) => [
  {
    key: "Cache-Control",
    value: `max-age=${time}, s-maxage=${time}, stale-while-revalidate=${time}`,
  },
  {
    key: "CDN-Cache-Control",
    value: `max-age=${time}`,
  },
  {
    key: "Cloudflare-CDN-Cache-Control",
    value: `max-age=${time}`,
  },
  {
    key: "Vercel-CDN-Cache-Control",
    value: `max-age=${time}`,
  },
];

const no_store = [
  { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
  { key: "CDN-Cache-Control", value: "no-store" },
  { key: "Cloudflare-CDN-Cache-Control", value: "no-store" },
  { key: "Vercel-CDN-Cache-Control", value: "no-store" },
];

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  serverExternalPackages: ["@google-cloud/firestore"],
  async headers() {
    return [
      {
        source: "/api/admin/:path*",
        headers: no_store,
      },
      {
        source: "/api/healthz",
        headers: no_store,
      },
      {
        source: "/healthz",
        headers: no_store,
      },
      {
        source: "/api/server_info",
        headers: no_store,
      },
      {
        source: "/api/users/:path*",
        headers: cache_control(300),
      },
      {
        source: "/pgc/view/v2/app/season",
        headers: cache_control(3600),
      },
      {
        source: "/pgc/view/web/season",
        headers: cache_control(3600),
      },
      {
        source: "/x/v2/search/type",
        headers: cache_control(1800),
      },
      {
        source: "/x/web-interface/search/type",
        headers: cache_control(1800),
      },
      {
        source: "/x/web-interface/wbi/search/type",
        headers: cache_control(1800),
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/healthz",
        destination: "/api/healthz",
      },
      {
        source: "/pgc/:path(.*)",
        destination: "/api/legacy/pgc/:path*",
      },
      {
        source: "/x/:path(.*)",
        destination: "/api/legacy/x/:path*",
      },
      {
        source: "/intl/:path(.*)",
        destination: "/api/legacy/intl/:path*",
      },
      {
        source: "/api/server_info(.*)",
        destination: "/api/legacy/server_info",
      },
      {
        source: "/bilibili.app.playurl.v1.PlayURL/:path(.*)",
        destination:
          "https://grpc.biliapi.net/api/grpc/bilibili.app.playurl.v1.PlayURL/:path*",
      },
      {
        source: "/bilibili.pgc.gateway.player.v1.PlayURL/:path(.*)",
        destination:
          "https://app.bilibili.com/api/grpc/bilibili.pgc.gateway.player.v1.PlayURL/:path*",
      },
      {
        source: "/bilibili.community.service.dm.v1.DM/:path(.*)",
        destination:
          "https://app.bilibili.com/api/grpc/bilibili.community.service.dm.v1.DM/:path*",
      },
    ];
  },
};

export default nextConfig;
