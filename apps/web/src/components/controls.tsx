"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe2, Link2, Menu, Monitor, Moon, Sun } from "lucide-react";
import { ThemeProvider, useTheme } from "next-themes";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@mh/core";

export function Theme({children}:{children:ReactNode}) {
  return <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>{children}</ThemeProvider>;
}

const subscribe = () => () => {};
export const useHydrated = () => useSyncExternalStore(subscribe,() => true,() => false);

export function ThemeControl() {
  const t = useTranslations();
  const {setTheme,theme} = useTheme();
  const hydrated = useHydrated();
  return <details className="theme-control">
    <summary className="icon-button" aria-label={t("theme")} title={t("theme")}>
      <Sun className="icon-sun" size={18}/><Moon className="icon-moon" size={18}/><ChevronDown size={12}/>
    </summary>
    <div className="popover">
      {([[Sun,"light"],[Moon,"dark"],[Monitor,"system"]] as const).map(([Icon,value]) =>
        <button key={value} type="button" aria-pressed={hydrated ? theme === value : undefined} onClick={(event) => {
          setTheme(value);
          event.currentTarget.closest("details")?.removeAttribute("open");
        }}>
          <Icon size={16}/>{t(value)}<span className="theme-check">{hydrated && theme === value && <Check size={14}/>}</span>
        </button>)}
    </div>
  </details>;
}

export function Language({href,preservePath=false}:{href:string;preservePath?:boolean}) {
  const locale = useLocale();
  const t = useTranslations();
  const other: Locale = locale === "fa" ? "en" : "fa";
  const pathname = usePathname();
  const alternate = preservePath ? "/"+other+pathname.slice(3) : href;
  return <Link href={alternate} hrefLang={other} className="lang-button" aria-label={t("language")} onClick={() => {
    document.cookie = "NEXT_LOCALE=" + other + "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  }}><Globe2 size={16}/><span lang={other}>{other === "en" ? "EN" : "فا"}</span></Link>;
}

export function MobileMenu({links}:{links:{href:string;label:string;active:boolean}[]}) {
  const t = useTranslations();
  return <details className="mobile-nav" onToggle={event=>{
    if(event.currentTarget.open) event.currentTarget.querySelector("a")?.focus();
  }} onKeyDown={event=>{
    if(event.key==="Escape"){
      event.currentTarget.open=false;
      event.currentTarget.querySelector("summary")?.focus();
    }
  }}>
    <summary className="icon-button" aria-label={t("menu")}><Menu size={21}/></summary>
    <nav className="popover" aria-label={t("menu")}>
      {links.map(({href,label,active}) => <Link key={href} href={href} aria-current={active ? "page" : undefined}
        onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link>)}
    </nav>
  </details>;
}

export function Share() {
  const t = useTranslations();
  const [status,setStatus] = useState<"idle"|"copied"|"failed">("idle");
  return <div className="share">
    <button className="button secondary" type="button" onClick={async () => {
      try { await navigator.clipboard.writeText(location.href); setStatus("copied"); }
      catch { setStatus("failed"); }
    }}>{status === "copied" ? <Check size={16}/> : <Link2 size={16}/>}
      {status === "copied" ? t("copied") : t("share")}</button>
    <span role="status">{status === "failed" ? t("cannotCopy") : status === "copied" ? t("copied") : ""}</span>
  </div>;
}
