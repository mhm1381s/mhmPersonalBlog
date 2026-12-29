import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { z } from "zod";
import { isKind, isLocale } from "@mh/core";
import { albumChoices, findAsset, getAdminEntry, listTerms } from "@mh/database";
import { messages } from "@mh/i18n";
import { requireOwner } from "@/features/admin/access";
import { EntryEditor } from "@/features/admin/editors";
import { localePath } from "@/lib/site";

export default async function AdminEntry({params,searchParams}:{params:Promise<{area:string;id:string;locale:string}>;searchParams:Promise<{story?:string}>}) {
  const {locale,area,id} = await params;
  if (!isLocale(locale) || !isKind(area) || (id !== "new" && !z.uuid().safeParse(id).success)) notFound();
  await requireOwner(locale);
  const t = messages[locale];
  const [entry,terms,gallery] = await Promise.all([
    id === "new" ? undefined : getAdminEntry(id),listTerms(),area === "gallery" ? albumChoices(locale) : undefined,
  ]);
  if (id !== "new" && (!entry || entry.kind !== area)) notFound();
  const media = (await Promise.all((entry?.media ?? []).map(findAsset))).flatMap((asset) =>
    asset ? [{id:asset.id,filename:asset.filename,mime:asset.mime,altFa:asset.altFa,altEn:asset.altEn,width:asset.width,height:asset.height}] : []);
  const albums = (gallery ?? []).filter((item) => item.id !== id);
  const base = localePath(locale,"admin/"+area);
  return <><Link className="back-link" href={base}>{t[area]}</Link>
    <header className="admin-heading section-head"><h1>{t[id === "new" ? "create" : "editing"]}</h1>
      {entry && <Link className="button secondary" href={base+"/"+id+"/preview"}><Eye size={17}/>{t.openPreview}</Link>}
    </header>
    <EntryEditor {...{entry,terms,media,albums,locale}} kind={area} story={(await searchParams).story === "1"}/>
  </>;
}
