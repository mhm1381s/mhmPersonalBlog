import type { MetadataRoute } from "next";
import { kinds, locales } from "@mh/core";
import { publishedRoutes } from "@mh/database";
import { entryPath, localePath, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  const site = siteUrl();
  const publicPages = ["","about",...kinds,"contact"];
  const entries = await publishedRoutes();
  const groups = new Map<string,Record<string,string>>();
  for (const entry of entries) {
    const alternatives = groups.get(entry.entryId) ?? {};
    alternatives[entry.locale] = site + localePath(entry.locale,entryPath(entry.kind,entry.slug));
    groups.set(entry.entryId,alternatives);
  }
  return [
    ...publicPages.flatMap((path) => locales.map((locale) => ({
      url:site+localePath(locale,path),
      alternates:{languages:Object.fromEntries(locales.map((item) => [item,site+localePath(item,path)]))},
    }))),
    ...entries.map((entry) => ({
      url:site+localePath(entry.locale,entryPath(entry.kind,entry.slug)),lastModified:new Date(entry.updatedAt),
      alternates:{languages:groups.get(entry.entryId)},
    })),
  ];
}
