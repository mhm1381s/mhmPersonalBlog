import Link from "next/link";
import { CircleDot } from "lucide-react";
import { type Locale } from "@mh/core";
import { listPublic } from "@mh/database";
import { messages } from "@mh/i18n";
import { entryPath, localePath } from "@/lib/site";
import { Photo } from "./display";

export async function Stories({locale}:{locale:Locale}) {
  const {items} = await listPublic("journal",locale,{stories:true,limit:8});
  if (!items.length) return null;
  const t = messages[locale];
  return <section className="stories-section" aria-label={t.stories}>
    <h2>{t.stories}</h2>
    <ul className="stories-list">{items.map((item) => {
      const cover = item.media.find((asset) => asset.mime.startsWith("image/"));
      return <li key={item.id}><Link href={localePath(locale,entryPath("journal",item.text.slug))}>
        <span className="story-thumb">{cover ? <Photo asset={cover} locale={locale} sizes="70px"/> : <CircleDot size={25} aria-hidden="true"/>}</span>
        <span>{item.text.title}</span>
      </Link></li>;
    })}</ul>
  </section>;
}
