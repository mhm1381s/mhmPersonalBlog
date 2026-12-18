import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { isKind, isLocale } from "@mh/core";
import { findAsset, getAdminEntry } from "@mh/database";
import { messages } from "@mh/i18n";
import { requireOwner } from "@/features/admin/access";
import { Attachments, Photo } from "@/components/display";
import { Markdown } from "@/components/markdown";
import { localePath } from "@/lib/site";

export default async function Preview({params}:{params:Promise<{area:string;id:string;locale:string}>}) {
  const {locale,area,id} = await params;
  if (!isLocale(locale) || !isKind(area) || !z.uuid().safeParse(id).success) notFound();
  await requireOwner(locale);
  const t = messages[locale];
  const item = await getAdminEntry(id);
  if (!item || item.kind !== area) notFound();
  const files = (await Promise.all(item.media.map(findAsset))).filter((asset) => asset !== undefined);
  return <><Link className="back-link" href={localePath(locale,"admin/"+area+"/"+id)}>{t.back}</Link>
    <header className="admin-heading"><h1>{t.privatePreview}</h1><p>{t[item.status]} · {t[item.visibility]}</p></header>
    {item.texts.map((text) => <article key={text.locale} className="form-section" lang={text.locale} dir={text.locale === "fa" ? "rtl" : "ltr"}>
      <h2>{text.title}</h2><p>{text.summary}</p><Markdown>{text.body}</Markdown>
      <div className="photo-grid">{files.filter((asset) => asset.mime.startsWith("image/")).map((asset) =>
        <Photo key={asset.id} asset={asset} locale={text.locale} sizes="(max-width: 760px) 100vw, 350px"/>)}</div>
      <Attachments media={files} locale={text.locale}/>
    </article>)}
  </>;
}
