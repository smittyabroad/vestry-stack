import type { NextConfig } from "next";

// Base path is build-time configurable so one codebase serves both the
// joy-project.org/vestry deploy (default "/vestry") and root-mounted hosted
// tenants (BASE_PATH="" -> root). Keep this default in sync with
// src/lib/basePath.ts. Next requires basePath to be undefined (not "") for root.
const rawBasePath = process.env.BASE_PATH ?? "/vestry";

const nextConfig: NextConfig = {
  output: "standalone",
  basePath: rawBasePath || undefined,
  // better-sqlite3 is a native module — keep it out of the bundle.
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    // file uploads can be larger than the default 1mb action limit
    serverActions: { bodySizeLimit: "30mb" },
  },
};

export default nextConfig;
