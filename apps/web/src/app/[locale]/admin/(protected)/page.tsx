import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, FileText, FolderCode, Image, NotebookPen, Settings, Tags } from "lucide-react";
import { isLocale, kinds } from "@mh/core";
import { messages } from "@mh/i18n";
import { requireOwner } from "@/features/admin/access";
import { localePath } from "@/lib/site";
const icons = {projects:FolderCode,articles:FileText,journal:NotebookPen,gallery:Camera,library:FileText,profile:Settings,media:Image,terms:Tags};

export default async function Dashboard({params}:{params:Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  await requireOwner(locale);
  const t = messages[locale];
  return <><header className="admin-heading"><h1>{t.dashboard}</h1></header>
    <div className="dashboard-grid">
      {([...kinds,"media","terms","profile"] as const).map((key) => {
        const Icon = icons[key];
        return <Link key={key} href={localePath(locale,"admin/"+key)} className="dashboard-link"><Icon size={20}/>{t[key]}</Link>;
      })}
    </div>
  </>;
}
