import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink, Github } from "lucide-react";
import { dateLabel, isKind, isLocale, searchText, type Kind, type Locale } from "@mh/core";
import { entryLocalizedSlugs, findPublic, listPublic } from "@mh/database";
import { messages } from "@mh/i18n";
import { Attachments, EntryCard, Pagination } from "@/components/display";
import { Lightbox } from "@/components/lightbox";
import { Markdown } from "@/components/markdown";
import { Share } from "@/components/controls";
import { SiteShell } from "@/components/shell";
import { entryPath, localePath, localizedMetadata, mediaPath } from "@/lib/site";

type Props = {params:Promise<{locale:string;section:string;slug:string}>;searchParams:Promise<{page?:string}>};
export const dynamic = "force-dynamic";

async function getDetails(params:Props["params"]) {
  const {locale,section,slug:segment} = await params;
  if (!isLocale(locale) || !isKind(section)) notFound();
  let slug: string;
  try { slug = searchText(decodeURIComponent(segment)); }
  catch { notFound(); }
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug) || slug.length > 100) notFound();
  const item = await findPublic(section,locale,slug);
  if (!item) notFound();
  const translations = await entryLocalizedSlugs(item.id);
  const other = translations.find((text) => text.locale !== locale);
  return {locale,section,slug,item,other};
}

export async function generateMetadata({params}:Props) {
  const {locale,section,slug,item,other} = await getDetails(params);
  const cover = item.media.find((asset) => asset.mime.startsWith("image/"));
  return localizedMetadata(locale,item.text.title,item.text.summary,entryPath(section,slug),
    other ? entryPath(section,other.slug) : undefined,cover ? mediaPath(cover.id) : undefined);
}

export default async function Detail({params,searchParams}:Props) {
  const {locale,section,item,other} = await getDetails(params);
  const t = messages[locale];
  const Back = locale === "fa" ? ArrowRight : ArrowLeft;
  const images = item.media.filter((asset) => asset.mime.startsWith("image/")).map((asset) => ({
    id:asset.id,alt:(locale === "en" ? asset.altEn : asset.altFa) || item.text.title,
    width:asset.width || 800,height:asset.height || 600,
  }));
  const words = item.text.body.trim().split(/\s+/).filter(Boolean).length;
  return <SiteShell locale={locale} section={section} alternate={other ? entryPath(section,other.slug) : section}>
    <article className="detail" data-kind={section}>
      <Link className="back-link" href={localePath(locale,section)}><Back size={17}/>{t[section]}</Link>
      <header className="page-heading">
        <h1><bdi>{item.text.title}</bdi></h1>
        {item.text.summary && <p>{item.text.summary}</p>}
        <div className="detail-meta">
          {item.publishedAt && <time dateTime={new Date(item.publishedAt).toISOString()}>{dateLabel(item.publishedAt,locale)}</time>}
          {section === "articles" && words > 0 && <span>{new Intl.NumberFormat(locale).format(Math.max(1,Math.ceil(words/200)))} {t.readTime}</span>}
          {item.projectStatus && <span>{item.projectStatus}</span>}
          {item.terms.map((term) => <Link className="tag" key={term.id} href={localePath(locale,section)+"?term="+term.id}>{term.labels[locale] || term.labels.en || term.labels.fa}</Link>)}
        </div>
      </header>
      {(item.repository || item.demo) && <div className="inline-actions">
        {item.repository && <a className="button secondary" href={item.repository} rel="noreferrer"><Github size={17}/>{t.source}</a>}
        {item.demo && <a className="button secondary" href={item.demo} rel="noreferrer"><ExternalLink size={17}/>{section === "projects" ? t.demo : t.openResource}</a>}
      </div>}
      {section !== "journal" && section !== "articles" && images.length > 0 && <Lightbox slides={images}/>}
      {section === "articles" ? <Markdown slides={images} locale={locale}>{item.text.body}</Markdown> : item.text.body && <Markdown>{item.text.body}</Markdown>}
      {section === "journal" && images.length > 0 && <Lightbox slides={images}/>}
      <Attachments media={item.media} locale={locale}/>
      {section === "gallery" && <AlbumItems locale={locale} section={section} id={item.id} slug={item.text.slug} page={(await searchParams).page}/>}
      <div className="detail-actions"><Share/></div>
    </article>
  </SiteShell>;
}

async function AlbumItems({locale,section,id,slug,page:requested}:{locale:Locale;section:Kind;id:string;slug:string;page?:string}) {
  const page = Math.min(1000,Math.max(1,Math.floor(Number(requested)) || 1));
  const {items,hasMore} = await listPublic(section,locale,{album:id,page});
  if (!items.length && page === 1) return null;
  return <section className="album-items"><h2>{messages[locale].photos}</h2>
    <div className="cards-grid">{items.map((item) => <EntryCard key={item.id} item={item} locale={locale}/>)}</div>
    <Pagination locale={locale} base={localePath(locale,entryPath(section,slug))} page={page} hasMore={hasMore} query={{}}/>
  </section>;
}
