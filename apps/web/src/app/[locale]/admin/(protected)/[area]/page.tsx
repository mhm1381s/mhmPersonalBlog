import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { bytesLabel, dateLabel, isKind, isLocale, type Kind, type Locale } from "@mh/core";
import { findAsset, getProfile, listAdmin, listAssets, listTerms } from "@mh/database";
import { messages } from "@mh/i18n";
import { getUploadLimit } from "@mh/storage";
import { Photo, Pagination } from "@/components/display";
import { ActionForm, DeleteButton } from "@/features/admin/forms";
import { writeMedia, writeTerm } from "@/features/admin/actions";
import { ProfileEditor } from "@/features/admin/editors";
import { Upload } from "@/features/admin/upload";
import { requireOwner } from "@/features/admin/access";
import { localePath, mediaPath } from "@/lib/site";

type Props = {params:Promise<{locale:string;area:string}>;searchParams:Promise<{q?:string;status?:string;page?:string}>};
export default async function AdminArea({params,searchParams}:Props) {
  const {locale,area} = await params;
  if (!isLocale(locale)) notFound();
  await requireOwner(locale);
  const t = messages[locale];
  const search = await searchParams;
  const query = typeof search.q === "string" ? search.q.slice(0,100) : "";
  const page = typeof search.page === "string" ? Math.min(1000,Math.max(1,Math.floor(Number(search.page)) || 1)) : 1;
  if (area === "profile") {
    const profile = await getProfile();
    const [portrait,outdoors,resume] = await Promise.all([profile.portrait,profile.outdoors,profile.resume].map(async (id) => {
      const file = id ? await findAsset(id) : undefined;
      return file ? [{id:file.id,filename:file.filename,mime:file.mime}] : [];
    }));
    return <><header className="admin-heading"><h1>{t.profile}</h1><p>{t.manageProfile}</p></header>
      <ProfileEditor profile={profile} media={{portrait,outdoors,resume}}/></>;
  }
  if (area === "terms") {
    const terms = await listTerms();
    return <><header className="admin-heading"><h1>{t.terms}</h1></header>
      <ActionForm action={writeTerm} className="form-section term-form">
        <label>{t.category} / {t.tag}<select name="type"><option value="category">{t.category}</option><option value="tag">{t.tag}</option></select></label>
        <label>{t.english}<input name="en" dir="ltr" maxLength={120}/></label>
        <label>{t.persian}<input name="fa" dir="rtl" maxLength={120}/></label>
        <button className="button primary" type="submit"><Plus size={16}/>{t.save}</button>
      </ActionForm>
      <div className="admin-list">{terms.map((term) => <ActionForm key={term.id} action={writeTerm} className="form-section term-form">
        <input type="hidden" name="id" value={term.id}/><input type="hidden" name="type" value={term.type}/>
        <span>{t[term.type]}</span>
        <label>{t.english}<input name="en" dir="ltr" defaultValue={term.labels.en} maxLength={120}/></label>
        <label>{t.persian}<input name="fa" dir="rtl" defaultValue={term.labels.fa} maxLength={120}/></label>
        <div className="inline-actions"><button className="button secondary" type="submit">{t.save}</button><DeleteButton/></div>
      </ActionForm>)}</div>
    </>;
  }
  if (area === "media") {
    const limit = getUploadLimit();
    const assets = await listAssets(query,31,(page-1)*30);
    const base = localePath(locale,"admin/media");
    return <><header className="admin-heading"><h1>{t.media}</h1><p>{t.mediaPolicy}</p></header>
      <div className="form-section"><h2>{t.upload}</h2><Upload max={limit}/><p className="form-note">{bytesLabel(limit,locale)} · JPG, PNG, WebP, PDF, TXT, MD</p></div>
      <form className="filters admin-filters" action={base}><label className="search-field">
        <Search size={16}/><span className="sr-only">{t.searchMedia}</span><input name="q" type="search" defaultValue={query} placeholder={t.searchMedia}/></label>
        <button className="button secondary">{t.search}</button></form>
      <div className="admin-media-grid">
        {assets.slice(0,30).map((asset) => <ActionForm key={asset.id} action={writeMedia} className="form-section media-edit">
          <input type="hidden" name="id" value={asset.id}/>
          {asset.mime.startsWith("image/") && <div className="media-tile"><Photo asset={asset} locale={locale} sizes="260px"/></div>}
          <a className="file-name" href={mediaPath(asset.id,true)}><bdi>{asset.filename}</bdi></a>
          <p className="form-note">{bytesLabel(asset.size,locale)} · {dateLabel(asset.createdAt,locale)}</p>
          <label>{t.altEn}<input name="altEn" dir="ltr" defaultValue={asset.altEn} maxLength={280}/></label>
          <label>{t.altFa}<input name="altFa" dir="rtl" defaultValue={asset.altFa} maxLength={280}/></label>
          <div className="inline-actions"><button className="button secondary" type="submit">{t.save}</button><DeleteButton/></div>
        </ActionForm>)}
      </div>
      {!assets.length && <p className="empty">{t.noItems}</p>}
      <Pagination {...{locale,base,page}} hasMore={assets.length>30} query={{q:query}}/>
    </>;
  }
  if (isKind(area)) return <EntryList kind={area} locale={locale} query={query} page={page} status={search.status ?? ""}/>;
  notFound();
}

async function EntryList({kind,locale,query,status,page}:{kind:Kind;locale:Locale;query:string;status:string;page:number}) {
  const t = messages[locale];
  const {items,hasMore} = await listAdmin(kind,query,status,page);
  const base = localePath(locale,"admin/"+kind);
  return <>
    <header className="admin-heading section-head"><h1>{t[kind]}</h1><Link className="button primary" href={base+"/new"}><Plus size={17}/>{t.create}</Link></header>
    <form className="filters admin-filters" action={base}>
      <label className="search-field"><Search size={16}/><span className="sr-only">{t.search}</span>
        <input name="q" type="search" maxLength={100} defaultValue={query} placeholder={t.searchHere}/></label>
      <label><span className="sr-only">{t.status}</span><select name="status" defaultValue={status}>
        <option value="">{t.all}</option><option value="draft">{t.draft}</option><option value="published">{t.published}</option>
      </select></label>
      <button className="button secondary">{t.search}</button>
    </form>
    {items.length > 0 ? <ul className="admin-list">
      {items.map((entry) => <li key={entry.id}>
        <Link href={base+"/"+entry.id}><bdi>{(entry.texts.find((text) => text.locale === locale) ?? entry.texts[0])?.title}</bdi></Link>
        <div><span className="tag">{t[entry.status]}</span><span className="tag">{t[entry.visibility]}</span><time>{dateLabel(entry.updatedAt,locale)}</time></div>
      </li>)}
    </ul> : <p className="empty">{t.noItems}</p>}
    <Pagination {...{locale,base,page,hasMore}} query={{q:query,status}}/>
  </>;
}
