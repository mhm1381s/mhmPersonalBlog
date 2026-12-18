import { cache } from "react";
import { ownerSession } from "@mh/auth";
import type { Locale } from "@mh/core";
import { redirect } from "next/navigation";

const check = cache(ownerSession);
export async function requireOwner(locale:Locale) {
  if (!await check()) redirect("/"+locale+"/admin/sign-in");
}
