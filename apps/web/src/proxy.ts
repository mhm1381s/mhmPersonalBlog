import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@mh/core";

export function proxy(request: NextRequest) {
  const saved = request.cookies.get("NEXT_LOCALE")?.value;
  const locale = saved && isLocale(saved) ? saved : "fa";
  const dest = request.nextUrl.clone();
  dest.pathname = "/" + locale + (dest.pathname === "/" ? "" : "/admin");
  const response = NextResponse.redirect(dest);
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export const config = {matcher:["/","/admin"]};
