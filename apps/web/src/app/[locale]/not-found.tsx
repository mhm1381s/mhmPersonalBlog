import Link from "next/link";
import { getLocale } from "next-intl/server";
import { messages } from "@mh/i18n";
import { SiteShell } from "@/components/shell";
import { localePath } from "@/lib/site";
export default async function NotFound() {
  const locale = await getLocale() === "en" ? "en" : "fa";
  const t = messages[locale];
  return <SiteShell locale={locale}><div className="page-heading"><h1>{t.notFound}</h1><p>{t.missing}</p>
    <Link href={localePath(locale)} className="button primary">{t.backHome}</Link></div></SiteShell>;
}
