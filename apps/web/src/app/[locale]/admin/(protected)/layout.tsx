import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Camera, Files, FolderCode, House, Image, LogOut, NotebookPen, Settings, Tags } from "lucide-react";
import { signOut } from "@mh/auth";
import { isLocale, kinds } from "@mh/core";
import { messages } from "@mh/i18n";
import { Language, ThemeControl } from "@/components/controls";
import { Wordmark } from "@/components/shell";
import { localePath, profile } from "@/lib/site";
import { requireOwner } from "@/features/admin/access";

const icons = {projects:FolderCode,articles:BookOpen,journal:NotebookPen,gallery:Camera,library:Files,profile:Settings,media:Image,terms:Tags};

export default async function OwnerLayout({children,params}:{
  children:React.ReactNode;params:Promise<{locale:string}>;
}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  await requireOwner(locale);
  const t = messages[locale];
  const p = await profile();
  const base = localePath(locale,"admin");
  const home = localePath(locale);
  async function logout() {"use server"; await signOut({redirectTo:home});}
  return <>
    <a className="skip" href="#admin-main">{t.skip}</a>
    <header className="site-header"><div className="wrap header-inner admin-header">
      <Link className="brand-link" href={base}><Wordmark brand={p.brand}/></Link>
      <div className="header-controls">
        <Link className="site-link" href={home}>{t.site}</Link>
        <Language href={localePath(locale === "en" ? "fa" : "en","admin")} preservePath/><ThemeControl/>
        <form action={logout}><button className="icon-button" aria-label={t.signout} title={t.signout}><LogOut size={18}/></button></form>
      </div>
    </div></header>
    <div className="wrap admin-frame">
      <aside className="sidebar"><nav aria-label={t.admin}><Link href={base}><House size={17}/>{t.dashboard}</Link>
        {[...kinds,"media","terms","profile"].map((item) => {
          const key = item as keyof typeof icons;
          const Icon = icons[key];
          return <Link key={item} href={base+"/"+item}><Icon size={17}/>{t[key]}</Link>;
        })}
      </nav></aside>
      <main id="admin-main" tabIndex={-1}>{children}</main>
    </div>
  </>;
}
