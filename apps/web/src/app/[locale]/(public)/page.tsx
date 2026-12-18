import Link from "next/link";
import { BookOpen, Camera, CircleUserRound, Code2, Download, Github, GraduationCap, NotebookPen } from "lucide-react";
import { notFound } from "next/navigation";
import { isLocale, type Kind } from "@mh/core";
import { findPublicAsset, listPublic } from "@mh/database";
import { messages } from "@mh/i18n";
import { EmptyState, EntryCard, Photo } from "@/components/display";
import { SiteShell } from "@/components/shell";
import { localePath, localizedMetadata, mediaPath, profile, siteUrl } from "@/lib/site";

type Props = {params:Promise<{locale:string}>};
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:Props) {
  const {locale} = await params;
  if (!isLocale(locale)) return {};
  const person = await profile();
  return localizedMetadata(locale,person[locale].name,person[locale].bio,"","",person.portrait ? mediaPath(person.portrait) : undefined);
}

export default async function Home({params}:Props) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const person = await profile();
  const [projects, articles, journal, gallery, portrait, outdoors] = await Promise.all([
    listPublic("projects",locale,{limit:3}),listPublic("articles",locale,{limit:2}),
    listPublic("journal",locale,{limit:2}),listPublic("gallery",locale,{limit:2}),
    person.portrait ? findPublicAsset(person.portrait) : undefined,
    person.outdoors ? findPublicAsset(person.outdoors) : undefined,
  ]);
  const p = person[locale];
  const github = person.links.find((link) => new URL(link.url).hostname === "github.com");
  const headings = [{kind:"articles",label:t.featured,items:articles.items,link:t.allArticles,Icon:BookOpen},
    {kind:"journal",label:t.latest,items:journal.items,link:t.allJournal,Icon:NotebookPen}] as const;
  const jsonLd = JSON.stringify({"@context":"https://schema.org","@type":"Person",name:p.name,jobTitle:p.role,
    url:siteUrl()+localePath(locale),sameAs:person.links.map(({url}) => url),
    ...(portrait ? {image:siteUrl()+mediaPath(portrait.id)} : {})}).replace(/</g,"\\u003c");

  return <SiteShell locale={locale}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd}}/>
    <section className="hero">
      <div className="hero-copy">
        <p className="hero-name"><span aria-hidden="true"/>{p.name}</p>
        <h1>{p.headline}</h1>
        <p className="hero-role">{p.role}</p>
        <p className="hero-bio">{p.bio}</p>
        <div className="hero-actions">
          <Link className="button primary" href={localePath(locale,"about")}><CircleUserRound size={17}/>{t.aboutMe}</Link>
          {github && <a className="button secondary" href={github.url} rel="noreferrer"><Github size={17}/>{github.label}</a>}
          {person.resume && <a className="button secondary" href={mediaPath(person.resume,true)}><Download size={17}/>{t.resume}</a>}
        </div>
      </div>
      <div className={"hero-visual" + (portrait ? " has-portrait" : "")}>
        {portrait ? <Photo asset={portrait} locale={locale} sizes="(max-width: 750px) 100vw, 510px" priority/>
          : <div className="monogram-art" aria-hidden="true" dir="ltr">
            <div className="art-grid"/><i className="orbit orbit-one"/><i className="orbit orbit-two"/>
            <i className="orbit orbit-three"/><i className="art-point point-one"/><i className="art-point point-two"/>
            <i className="art-plus plus-one"/><i className="art-plus plus-two"/>
            <span className="big-monogram">MH<span>.</span></span>
          </div>}
      </div>
    </section>
    <section className="quick-profile" aria-label={t.learning}>
      <div><GraduationCap size={19}/><span>{p.education[0] || p.role}</span></div>
      <div><Code2 size={18}/><span className="focus-summary"><span>{t.learning}</span><bdi>{p.focus.slice(0,2).join(" · ")}</bdi></span></div>
    </section>
    <section className="home-section">
      <div className="section-head"><h2>{t.selected}</h2><Link href={localePath(locale,"projects")}>{t.allProjects}</Link></div>
      {projects.items.length ? <div className="cards-grid">{projects.items.map((item,index) => <EntryCard key={item.id} {...{item,index,locale}}/>)}</div>
        : <EmptyState kind="projects" locale={locale}/>}
    </section>
    <div className="editorial-grid home-section">
      {headings.map(({kind,label,items,link,Icon}) => <section key={kind} className="editorial-panel">
        <div className="section-head"><h2><Icon size={19}/>{label}</h2><Link href={localePath(locale,kind)}>{link}</Link></div>
        {items.length ? items.map((item) => <EntryCard key={item.id} item={item} locale={locale}/>)
          : <EmptyState kind={kind as Kind} locale={locale}/>}
      </section>)}
    </div>
    <div className="editorial-grid home-section">
      <section className="editorial-panel stack-panel"><div className="section-head"><h2><Code2 size={19}/>{t.stack}</h2></div>
        <ul className="technology-list">{person.tech.map((name,i) => <li key={name+i}><bdi>{name}</bdi></li>)}</ul>
      </section>
      <section className="editorial-panel"><div className="section-head"><h2><Camera size={19}/>{t.gallery}</h2><Link href={localePath(locale,"gallery")}>{t.openGallery}</Link></div>
        {outdoors ? <Link className="outdoor" href={localePath(locale,"gallery")}><Photo asset={outdoors} locale={locale} sizes="(max-width: 750px) 100vw, 520px"/></Link>
          : gallery.items.length ? gallery.items.map((item) => <EntryCard key={item.id} item={item} locale={locale}/>)
            : <EmptyState kind="gallery" locale={locale}/>}
      </section>
    </div>
  </SiteShell>;
}
