import Image from "next/image";
import Link from "next/link";
import { BookOpen, Camera, Code2, Download, FileText, FolderCode, NotebookPen, Terminal, Text, type LucideIcon } from "lucide-react";
import { bytesLabel, dateLabel, type Kind, type Locale } from "@mh/core";
import type { Asset, PublicEntry } from "@mh/database";
import { messages } from "@mh/i18n";
import { entryPath, localePath, mediaPath, queryString } from "@/lib/site";

export const icons:Record<Kind,LucideIcon> = {projects:FolderCode,articles:BookOpen,journal:NotebookPen,gallery:Camera,library:FileText};
const projectIcons = [Terminal,Code2,Text];
export const emptyKey = {projects:"noProjects",articles:"noArticles",journal:"noJournal",gallery:"noGallery",library:"noLibrary"} as const;
export const introKey = {projects:"projectIntro",articles:"articleIntro",journal:"journalIntro",gallery:"galleryIntro",library:"libraryIntro"} as const;
export function Photo({asset,locale,sizes,priority=false}:{asset:Asset;locale:Locale;sizes:string;priority?:boolean}) {
  const alt = (locale === "fa" ? asset.altFa : asset.altEn) || messages[locale].photoAlt;
  return <Image src={mediaPath(asset.id)} alt={alt} width={asset.width ?? 800} height={asset.height ?? 600}
    sizes={sizes} loading={priority ? "eager" : undefined} fetchPriority={priority ? "high" : undefined}/>;
}

export function EntryCard({item,locale,index=0,heading:Heading="h3"}:{item:PublicEntry;locale:Locale;index?:number;heading?:"h2"|"h3"}) {
  const t = messages[locale];
  const cover = item.media.find((asset) => asset.mime.startsWith("image/"));
  const file = item.media.find((asset) => !asset.mime.startsWith("image/"));
  const Icon = item.kind === "projects" ? projectIcons[index % projectIcons.length] : icons[item.kind];
  const title = <bdi>{item.text.title}</bdi>;
  const body = item.text.body.trim();
  const summary = item.text.summary || (item.kind === "journal" ? body.slice(0,260) + (body.length > 260 ? "…" : "") : "");
  return <article className={"item-card " + item.kind + "-card"}>
    {cover ? <div className="card-cover"><Photo asset={cover} locale={locale} sizes="(max-width: 640px) 100vw, 640px"/></div>
      : item.kind === "projects" ? <div className={"project-mark project-mark-" + index % projectIcons.length}><Icon size={22} strokeWidth={1.6}/></div> : null}
    <div className="item-body">
      {item.kind !== "projects" && item.publishedAt && <time dateTime={new Date(item.publishedAt).toISOString()}>{dateLabel(item.publishedAt,locale)}</time>}
      <Heading><Link className="card-link" href={localePath(locale,entryPath(item.kind,item.text.slug))}>{title}</Link></Heading>
      {summary && <p>{summary}</p>}
      <div className="item-meta">
        {item.kind === "articles" && body && <span>{new Intl.NumberFormat(locale).format(Math.ceil(body.split(/\s+/).length/200))} {t.readTime}</span>}
        {item.projectStatus && <span>{item.projectStatus}</span>}
        {file && item.kind === "library" && <span>{file.mime === "application/pdf" ? "PDF" : file.filename.split(".").pop()?.toUpperCase()} · {bytesLabel(file.size,locale)}</span>}
        {item.terms.slice(0,4).map((term) => <span className="tag" key={term.id}>{term.labels[locale] || term.labels.en || term.labels.fa}</span>)}
        {item.kind === "library" && !file && <span>{t.open}</span>}
      </div>
      {item.kind === "articles" && <span className="read-link">{t.readArticle} <span aria-hidden="true">{locale==="fa"?"←":"→"}</span></span>}
    </div>
  </article>;
}

export function EmptyState({kind,locale,filtered=false}:{kind:Kind;locale:Locale;filtered?:boolean}) {
  const Icon = icons[kind];
  return <div className="empty"><Icon size={23} strokeWidth={1.5}/><p>{messages[locale][filtered ? "noResults" : emptyKey[kind]]}</p></div>;
}

export function Pagination({locale,base,page,hasMore,query}:{locale:Locale;base:string;page:number;hasMore:boolean;query:Record<string,string|undefined>}) {
  const t = messages[locale];
  if (page === 1 && !hasMore) return null;
  return <nav className="pagination" aria-label={t.page}>
    {page > 1 && <Link className="button secondary" href={base+queryString({...query,page:page > 2 ? page-1 : undefined})}>{t.previous}</Link>}
    <span>{t.page} {new Intl.NumberFormat(locale).format(page)}</span>
    {hasMore && <Link className="button secondary" href={base+queryString({...query,page:page+1})}>{t.next}</Link>}
  </nav>;
}

export function Attachments({media,locale}:{media:Asset[];locale:Locale}) {
  const t = messages[locale];
  const files = media.filter((asset) => !asset.mime.startsWith("image/"));
  if (!files.length) return null;
  return <section className="attachment-list"><h2>{t.attachments}</h2><ul>
    {files.map((file) => <li key={file.id}><a href={mediaPath(file.id,true)}><Download size={18}/><bdi>{file.filename}</bdi>
      <span>{bytesLabel(file.size,locale)}</span></a></li>)}
  </ul></section>;
}
