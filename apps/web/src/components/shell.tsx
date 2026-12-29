import Link from "next/link";
import { LockKeyhole, Rss } from "lucide-react";
import { type Locale } from "@mh/core";
import { messages } from "@mh/i18n";
import { localePath, profile } from "@/lib/site";
import { Language, MobileMenu, ThemeControl } from "./controls";

import { PublicMotion } from "./public-motion";

const nav = ["home","articles","projects","journal","gallery","library","about","contact"] as const;
export function Wordmark({brand}:{brand:string}) {
  return <span className="wordmark" dir="ltr"><span className="wordmark-icon" aria-hidden="true">MH</span><span>{brand}</span></span>;
}

export async function SiteShell({locale,section,alternate,children}:{
  locale:Locale;section?:string;alternate?:string;children:React.ReactNode;
}) {
  const t = messages[locale];
  const p = await profile();
  const other = locale === "en" ? "fa" : "en";
  const links = nav.map((key) => ({href:localePath(locale,key === "home" ? "" : key),label:t[key],active:key === (section ?? "home")}));
  return <>
    <PublicMotion/>
    <a className="skip" href="#main">{t.skip}</a>
    <header className="site-header">
      <div className="wrap header-inner">
        <Link href={localePath(locale)} className="brand-link"><Wordmark brand={p.brand}/></Link>
        <nav className="desktop-nav" aria-label={t.menu}>
          {links.map(({href,label,active}) => <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>)}
        </nav>
        <div className="header-controls">
          <Language href={localePath(other,alternate ?? (section === "home" ? "" : section))}/>
          <ThemeControl/><MobileMenu links={links}/>
          <Link className="icon-button studio-enter" href={localePath(locale,"admin")} aria-label={t.dashboard} title={t.dashboard}><LockKeyhole size={17}/></Link>
        </div>
      </div>
    </header>
    <main id="main" className="wrap site-main" tabIndex={-1}>{children}</main>
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <Link href={localePath(locale)}><Wordmark brand={p.brand}/></Link>
        <div className="footer-links">{links.slice(1,-1).map(link=><Link key={link.href} href={link.href}>{link.label}</Link>)}</div>
        <div className="footer-links">
          {p.links.map(({label,url},i) => <a key={url+i} href={url} rel="noreferrer">{label}</a>)}
          <Link className="button primary" href={localePath(locale,"contact")}>{t.contact}</Link>
          <Link className="studio-enter" href={localePath(locale,"admin")}><LockKeyhole size={15}/>{t.dashboard}</Link>
          <a href={"/rss/" + locale} aria-label={t.rss} title={t.rss}><Rss size={17}/></a>
        </div>
      </div>
    </footer>
  </>;
}
