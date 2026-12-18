import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  ...(process.env.MH_E2E === "1" ? {distDir:".next-e2e",typescript:{tsconfigPath:"tsconfig.e2e.json"}} : {}),
  transpilePackages:["@mh/core","@mh/database","@mh/i18n","@mh/auth","@mh/storage"],
  outputFileTracingIncludes:{"/**":["./editorial/**/*","../../packages/database/migrations/**/*"]},
  serverExternalPackages:["@libsql/client","sharp"],
  poweredByHeader:false,
  devIndicators:false,
  images:{loader:"custom",loaderFile:"./src/lib/media-loader.ts",deviceSizes:[640,1080,1920],imageSizes:[]},
  allowedDevOrigins:process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [],
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
      {key:"Content-Security-Policy",value:"object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"},
    ]}];
  },
};
export default createNextIntlPlugin("./src/i18n/request.ts")(config);
