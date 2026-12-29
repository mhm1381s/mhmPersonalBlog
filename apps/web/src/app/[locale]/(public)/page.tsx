import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Camera, Flag, Gamepad2, Instagram, Linkedin, Puzzle, Send, Trophy, Github, type LucideIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { isLocale, type Kind } from "@mh/core";
import { findPublicAsset, listPublic, type PublicEntry } from "@mh/database";
import { messages } from "@mh/i18n";
import { EmptyState, EntryCard, Photo } from "@/components/display";
import { Stories } from "@/components/stories";
import { SiteShell } from "@/components/shell";
import { localePath, localizedMetadata, mediaPath, profile, siteUrl } from "@/lib/site";

type Props = {params:Promise<{locale:string}>};
export const dynamic = "force-dynamic";
const coverId = "70b081bf-4808-4efb-970a-b3444f726001";
const iconFor:Record<string,LucideIcon> = {Instagram,Telegram:Send,LinkedIn:Linkedin,GitHub:Github};

export async function generateMetadata({params}:Props) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  const person = await profile();
  return localizedMetadata(locale,person[locale].name,person[locale].bio,"","",mediaPath(person.portrait ?? coverId));
}

export default async function Home({params}:Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const person = await profile();
  const [projects,journal,gallery,library,research,portrait,cover] = await Promise.all([
    listPublic("projects",locale,{limit:3}),listPublic("journal",locale,{limit:3}),
    listPublic("gallery",locale,{limit:2}),listPublic("library",locale,{limit:3}),listPublic("articles",locale,{limit:3,chronological:true}),
    person.portrait ? findPublicAsset(person.portrait) : undefined,findPublicAsset(coverId),
  ]);
  const p = person[locale];
  const fa = locale === "fa";
  const Arrow = fa ? ArrowLeft : ArrowRight;
  const topics = [
    {icon:Puzzle,title:fa ? "شطرنج" : "Chess",id:"ab6d1d54-8f81-47fe-a377-2ac5d1d2b001"},
    {icon:Trophy,title:fa ? "فوتبال و بایرن" : "Football & Bayern",id:"ab6d1d54-8f81-47fe-a377-2ac5d1d2b002"},
    {icon:Camera,title:fa ? "عکاسی" : "Photography",id:"ab6d1d54-8f81-47fe-a377-2ac5d1d2b003"},
    {icon:Gamepad2,title:fa ? "بازی" : "Gaming",id:"ab6d1d54-8f81-47fe-a377-2ac5d1d2b004"},
    {icon:Flag,title:fa ? "فرمول یک" : "Formula 1",id:"ab6d1d54-8f81-47fe-a377-2ac5d1d2b005"},
  ];

  const collections:{kind:Kind;label:string;items:PublicEntry[]}[] = [
    {kind:"gallery",label:t.gallery,items:gallery.items},
    {kind:"library",label:t.library,items:library.items},
  ];
  const jsonLd = JSON.stringify({"@context":"https://schema.org","@type":"Person",name:p.name,jobTitle:p.role,
    url:siteUrl()+localePath(locale),sameAs:person.links.map(({url}) => url),
    ...(portrait ? {image:siteUrl()+mediaPath(portrait.id)} : {})}).replace(/</g,"\\u003c");

  return <SiteShell locale={locale}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd}}/>
    <section className="hero magazine-hero" id="home">
      <div className="aurora" aria-hidden="true"><i/><i/><i/></div>
      <div className="hero-copy">
        <p className="hero-name"><span aria-hidden="true"/>{p.name}</p>
        <h1>{p.headline}</h1>
        <p className="hero-role">{p.role}</p>
        <p className="hero-bio">{p.bio}</p>
        <div className="hero-actions">
          <Link className="button primary" href="#articles"><BookOpen size={17}/>{t.latestArticles}</Link>
          <Link className="button secondary about-link" href={localePath(locale,"about")}>{t.aboutMe}<Arrow size={16}/></Link>
        </div>
        <div className="hero-socials">{person.links.map(({label,url}) => {
          const Icon = iconFor[label];
          return <a key={url} href={url} rel="noreferrer" aria-label={label}>{Icon && <Icon size={16}/>}<bdi>{label}</bdi></a>;
        })}</div>
      </div>
      <figure className="hero-visual">
        {(portrait ?? cover) && <Photo asset={(portrait ?? cover)!} locale={locale} sizes="(max-width: 760px) 100vw, 630px" priority/>}
        {!portrait && cover && <figcaption>{fa ? "میزِ آرام · تصویرسازی" : "A Quiet Desk · Illustration"}</figcaption>}
      </figure>
    </section>
    <section className="home-section magazine-section" id="articles">
      <div className="section-head"><h2>{t.latestArticles}</h2><Link href={localePath(locale,"articles")}>{t.allArticles} <Arrow size={16}/></Link></div>
      {research.items.length ? <div className="cards-grid bento">{research.items.map(item => <EntryCard key={item.id} item={item} locale={locale}/>)}</div>
        : <EmptyState kind="articles" locale={locale}/>}
    </section>
    <section className="home-section magazine-section" id="projects">
      <div className="section-head"><h2>{t.selected}</h2><Link href={localePath(locale,"projects")}>{t.allProjects} <Arrow size={16}/></Link></div>
      {projects.items.length ? <div className="cards-grid bento">{projects.items.map((item,index) => <EntryCard key={item.id} {...{item,index,locale}}/>)}</div>
        : <EmptyState kind="projects" locale={locale}/>}
    </section>
    <Stories locale={locale}/>
    <section className="home-section magazine-section" id="journal-home">
      <div className="section-head"><h2>{t.latest}</h2><Link href={localePath(locale,"journal")}>{t.allJournal} <Arrow size={16}/></Link></div>
      {journal.items.length ? <div className="cards-grid magazine-stories">{journal.items.map((item) => <EntryCard key={item.id} item={item} locale={locale}/>)}</div>
        : <EmptyState kind="journal" locale={locale}/>}
    </section>
    <div className="magazine-collections">
      {collections.map(({kind,label,items}) => <section key={kind} id={kind} className="home-section magazine-section">
        <div className="section-head"><h2>{label}</h2><Link href={localePath(locale,kind)}>{fa ? "مشاهدهٔ همه" : "Browse all"} <Arrow size={16}/></Link></div>
        {items.length ? <div className={kind === "gallery" ? "gallery-teasers" : "library-teasers"}>{items.map((item) => <EntryCard key={item.id} item={item} locale={locale}/>)}</div>
          : <EmptyState kind={kind} locale={locale}/>}
      </section>)}
    </div>
    <section className="topic-bar" aria-label={t.interests}>
      <p>{t.interests}</p>
      <div>{topics.map(({icon:Icon,title,id}) => <Link key={id} href={localePath(locale,"journal")+"?term="+id}><Icon size={17}/>{title}</Link>)}</div>
      <Link href="#journal-home" aria-label={t.journal} className="topic-scroll"><ArrowDown size={18}/></Link>
    </section>
  </SiteShell>;
}
