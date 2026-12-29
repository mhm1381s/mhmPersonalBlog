import Link from "next/link";
import { ExternalLink, Github, Search } from "lucide-react";
import { notFound } from "next/navigation";
import { isKind, isLocale, type Kind, type Locale } from "@mh/core";
import { findPublicAsset, listPublic, listPublicTerms } from "@mh/database";
import { messages } from "@mh/i18n";
import { EmptyState, EntryCard, introKey, Pagination, Photo } from "@/components/display";
import { Lightbox } from "@/components/lightbox";
import { Stories } from "@/components/stories";
import { SiteShell } from "@/components/shell";
import { localePath, localizedMetadata, profile } from "@/lib/site";

type Props = {params:Promise<{locale:string;section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:Props) {
  const {locale,section} = await params;
  if (!isLocale(locale)) return {};
  const t = messages[locale];
  if (section === "about" || section === "contact") return localizedMetadata(locale,t[section],t[section === "about" ? "aboutIntro" : "contactIntro"],section,section);
  if (isKind(section)) return localizedMetadata(locale,t[section],t[introKey[section]],section,section);
  return {};
}
const stringValue = (value:string|string[]|undefined) => typeof value === "string" ? value : "";

async function About({locale}:{locale:Locale}) {
  const p = await profile();
  const person = p[locale];
  const t = messages[locale];
  const portrait = p.portrait ? await findPublicAsset(p.portrait) : undefined;
  const facts = ["experience","education","certifications","learning"] as const;
  return <div className="about-layout">
    <article>
      <header className="page-heading"><h1>{person.name}</h1><p>{person.role}</p></header>
      <p className="lead">{person.bio}</p>
      <div className="timeline">
        {facts.map((key) => <section key={key}><h2>{t[key]}</h2><ul>
          {(key === "learning" ? person.focus : person[key]).map((value,index) => <li key={value+index}>{value}</li>)}
        </ul></section>)}
        <section><h2>{t.stack}</h2><ul className="technology-list">{p.tech.map((name,index) => <li key={name+index}><bdi>{name}</bdi></li>)}</ul></section>
        <section><h2>{t.interests}</h2><p>{person.interests.join(locale === "fa" ? "، " : ", ")}</p></section>
      </div>
    </article>
    {portrait && <aside className="about-portrait"><Photo asset={portrait} locale={locale} sizes="(max-width: 760px) 100vw, 350px"/></aside>}
  </div>;
}

async function Contact({locale}:{locale:Locale}) {
  const t = messages[locale];
  const p = await profile();
  return <><header className="page-heading"><h1>{t.contact}</h1><p>{t.contactIntro}</p></header>
    {p.links.length ? <ul className="contact-list">{p.links.map(({url,label},i) => {
      const Icon = new URL(url).hostname === "github.com" ? Github : ExternalLink;
      return <li key={url+i}><a href={url} rel="noreferrer"><Icon size={20}/><span><bdi>{label}</bdi></span></a></li>;
    })}</ul> : <p>{t.emptyLinks}</p>}
  </>;
}

async function Collection({locale,kind,search}:{locale:Locale;kind:Kind;search:Awaited<Props["searchParams"]>}) {
  const t = messages[locale];
  const query = stringValue(search.q).trim().slice(0,100);
  const term = stringValue(search.term).slice(0,36);
  const page = Math.max(1,Math.min(1000,Math.floor(Number(stringValue(search.page))) || 1));
  const hasFilters = kind !== "gallery";
  const [{items,hasMore},terms,p] = await Promise.all([
    listPublic(kind,locale,{query,term,page,chronological:kind === "articles",rootsOnly:kind === "gallery"}),
    hasFilters ? listPublicTerms(kind,locale) : [],
    kind === "gallery" && page === 1 ? profile() : undefined,
  ]);
  const profileMedia = p ? await Promise.all([p.portrait,p.outdoors].filter((id):id is string => Boolean(id)).map(findPublicAsset)) : [];
  const slides = profileMedia.flatMap((asset) => asset && asset.mime.startsWith("image/") ? [{
    id:asset.id,alt:(locale === "fa" ? asset.altFa : asset.altEn) || t.photoAlt,width:asset.width || 800,height:asset.height || 600,
  }] : []);
  const base = localePath(locale,kind);
  return <>
    <header className="page-heading"><h1>{t[kind]}</h1><p>{t[introKey[kind]]}</p></header>
    {kind === "journal" && page === 1 && !query && !term && <Stories locale={locale}/>}
    {hasFilters && <form className="filters" action={base} method="get" aria-label={t.filters}>
      <label className="search-field"><Search size={17}/><span className="sr-only">{t.search}</span>
        <input type="search" name="q" defaultValue={query} placeholder={kind === "library" ? t.searchDocuments : t.searchHere} maxLength={100}/>
      </label>
      {terms.length > 0 && <label><span className="sr-only">{t.terms}</span>
        <select name="term" defaultValue={term}><option value="">{t.all}</option>
          {(["category","tag"] as const).map((type) => terms.some((term) => term.type === type) &&
            <optgroup key={type} label={type === "category" ? t.categories : t.tags}>
              {terms.filter((term) => term.type === type).map((term) => <option value={term.id} key={term.id}>{term.labels[locale] || term.labels.en || term.labels.fa}</option>)}
            </optgroup>)}
        </select></label>}
      <button className="button primary">{t.search}</button>
      {(query || term) && <Link className="button secondary" href={base}>{t.clear}</Link>}
    </form>}
    {slides.length > 0 && <section className="gallery-profile" aria-label={t.photos}><Lightbox slides={slides}/></section>}
    {items.length > 0 ? <div className={kind === "journal" ? "journal-list" : "cards-grid"}>
      {items.map((item,index) => <EntryCard key={item.id} heading="h2" {...{item,index,locale}}/>)}
    </div> : !slides.length && <EmptyState kind={kind} locale={locale} filtered={Boolean(query || term)}/>}
    <Pagination {...{locale,base,page,hasMore}} query={{q:query,term}}/>
  </>;
}

export default async function Page({params,searchParams}:Props) {
  const {locale,section} = await params;
  if (!isLocale(locale)) notFound();
  if (section !== "about" && section !== "contact" && !isKind(section)) notFound();
  return <SiteShell locale={locale} section={section}>
    {section === "about" ? <About locale={locale}/> : section === "contact" ? <Contact locale={locale}/>
      : <Collection locale={locale} kind={section} search={await searchParams}/>}
  </SiteShell>;
}
