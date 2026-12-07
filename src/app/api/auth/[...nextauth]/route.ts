import { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { BASE_PATH } from "@/lib/basePath";

// Next.js strips the basePath from the request URL before it reaches this
// handler, but Auth.js is configured with basePath "${BASE_PATH}/api/auth" so
// that the Google redirect_uri includes it. Re-add the prefix here so the path
// Auth.js parses matches its configured basePath. When BASE_PATH is "" (root)
// there's nothing to re-add.
function withBasePath(req: NextRequest): NextRequest {
  if (!BASE_PATH) return req;
  const url = new URL(req.url);
  if (!url.pathname.startsWith(BASE_PATH + "/")) {
    url.pathname = BASE_PATH + url.pathname;
    return new NextRequest(url, req);
  }
  return req;
}

export const GET = (req: NextRequest) => handlers.GET(withBasePath(req));
export const POST = (req: NextRequest) => handlers.POST(withBasePath(req));
