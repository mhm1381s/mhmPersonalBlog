"use client";
import { useRef,useState } from "react";
import { useTranslations } from "next-intl";
import type { Kind, Locale, Profile } from "@mh/core";
import type { getAdminEntry, Term } from "@mh/database";
import { Markdown } from "@/components/markdown";
import { ActionForm, DeleteButton } from "./forms";
import { writeEntry, removeEntry, writeProfile } from "./actions";
import { MediaPicker, type MediaOption } from "./media-picker";

type Editable = NonNullable<Awaited<ReturnType<typeof getAdminEntry>>>;
const languages = ["fa","en"] as const;

function Translation({language,value,images}:{images?:MediaOption[];language:Locale;value?:Editable["texts"][number]}) {
  const t = useTranslations();
  const area=useRef<HTMLTextAreaElement>(null);
  const slides=images?.filter(item=>item.mime.startsWith("image/")).map(item=>({
    id:item.id,alt:(language==="fa"?item.altFa:item.altEn)||item.filename,width:item.width||800,height:item.height||600
  }));
  const [body,setBody] = useState(value?.body ?? "");
  const [preview,setPreview] = useState(false);
  return <section className="form-section" lang={language} dir={language === "fa" ? "rtl" : "ltr"}>
    <h2>{t(language === "en" ? "english" : "persian")}</h2>
    <label className="check"><input type="checkbox" name={language+".visible"} defaultChecked={value?.visible ?? true}/>{t("publishTranslation")}</label>
    <label>{t("title")}<input name={language+".title"} defaultValue={value?.title} maxLength={150}/></label>
    <label>{t("slug")}<input name={language+".slug"} defaultValue={value?.slug} maxLength={100}
      pattern={String.raw`[\p{L}\p{N}]+(?:\x2D[\p{L}\p{N}]+)*`}/></label>
    <label>{t("summary")}<textarea name={language+".summary"} defaultValue={value?.summary} rows={2} maxLength={400}/></label>
    <label>{t("body")}<textarea ref={area} name={language+".body"} value={body} onChange={(event) => setBody(event.target.value)} rows={8} maxLength={80000}/></label>
    {slides && slides.length>1 && <select aria-label={t("insertImage")} value="" onChange={event=>{
      const slide=slides.find(s=>s.id===event.target.value),el=area.current;
      if(!slide||!el)return;
      const start=el.selectionStart;
      const alt=slide.alt.replace(/[\[\]\\\r\n]/g," ");
      const markup="\n\n!["+alt+"](/api/media/"+slide.id+"?w=1920)\n\n";
      const next=body.slice(0,start)+markup+body.slice(el.selectionEnd);
      if(next.length>80000)return;
      setBody(next);
      el.dispatchEvent(new Event("input",{bubbles:true}));
      requestAnimationFrame(()=>{el.focus();el.setSelectionRange(start+markup.length,start+markup.length)});
    }}><option value="">{t("insertImage")}</option>{slides.slice(1).map(s=><option key={s.id} value={s.id}>{s.alt}</option>)}</select>}
    <button className="button secondary" type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>{t("preview")}</button>
    {preview && <div className="markdown-preview"><Markdown locale={language} slides={slides}>{body}</Markdown></div>}
  </section>;
}

export function EntryEditor({entry,terms,media,albums,kind,locale,story=false}:{
  entry?:Editable;terms:Term[];media:MediaOption[];albums:{id:string;title:string}[];kind:Kind;locale:Locale;story?:boolean;
}) {
  const t = useTranslations();
  const [selected,setSelected]=useState(media);
  return <>
    <ActionForm action={writeEntry} track className="editor">
      <input type="hidden" name="kind" value={kind}/><input type="hidden" name="locale" value={locale}/>
      {entry && <input type="hidden" name="id" value={entry.id}/>}
      <p className="form-note">{t("translationHelp")}</p>
      <div className="edit-grid">
        {languages.map((language) => <Translation images={kind==="articles"?selected:undefined} key={language} language={language} value={entry?.texts.find((item) => item.locale === language)}/>)}
      </div>
      <section className="form-section publish-section">
        <h2>{t("settings")}</h2>
        <div className="edit-grid">
          <label>{t("visibility")}<select name="visibility" defaultValue={entry?.visibility ?? "public"}>
            <option value="public">{t("public")}</option><option value="private">{t("private")}</option></select></label>
          <label>{t("category")}<select name="category" defaultValue={entry?.labels.find(({type}) => type === "category")?.id || ""}>
            <option value="">{t("all")}</option>{terms.filter(({type}) => type === "category").map(({id,labels}) =>
              <option key={id} value={id}>{labels[locale] || labels.en || labels.fa}</option>)}</select></label>
        </div>
        {kind === "gallery" && <label>{t("album")}<select name="album" defaultValue={entry?.album || ""}>
          <option value="">—</option>{albums.map(({id,title}) => <option key={id} value={id}>{title}</option>)}</select></label>}
        {kind === "projects" && <div className="edit-grid">
          <label>{t("repository")}<input name="repository" type="url" dir="ltr" defaultValue={entry?.repository}/></label>
          <label>{t("demoUrl")}<input name="demo" type="url" dir="ltr" defaultValue={entry?.demo}/></label>
          <label>{t("projectStatus")}<input name="projectStatus" defaultValue={entry?.projectStatus} maxLength={80}/></label>
        </div>}
        {kind === "journal" && <label className="check"><input name="story" type="checkbox" defaultChecked={entry ? entry.expiresAt !== null : story}/>{t("story24h")}</label>}
        {(kind === "library" || kind === "articles") && <label>{t("resourceLink")}
          <input name="demo" type="url" dir="ltr" defaultValue={entry?.demo} placeholder="https://"/>
        </label>}
        <label className="check"><input name="featured" type="checkbox" defaultChecked={entry?.featured}/>{t("featuredLabel")}</label>
        {terms.some(({type}) => type === "tag") && <fieldset className="tag-field"><legend>{t("tags")}</legend>
          {terms.filter(({type}) => type === "tag").map(({id,labels}) => <label key={id} className="check">
            <input name="tags" type="checkbox" value={id} defaultChecked={entry?.labels.some((term) => term.id === id)}/>
            {labels[locale] || labels.en || labels.fa}</label>)}</fieldset>}
        <MediaPicker label={t("media")} initial={media} onSelection={setSelected}/>
        <p className="form-note">{t("mediaHelp")} {t("mediaPolicy")}</p>
        <div className="inline-actions">
          <button type="submit" name="intent" value="draft" className="button secondary">{t(entry?.status === "published" ? "unpublish" : "saveDraft")}</button>
          <button type="submit" name="intent" value="published" className="button primary">{t(entry?.status === "published" ? "save" : "publish")}</button>
        </div>
      </section>
    </ActionForm>
    {entry && <ActionForm className="delete-form" action={removeEntry}>
      <input type="hidden" name="id" value={entry.id}/><input type="hidden" name="kind" value={kind}/><input type="hidden" name="locale" value={locale}/>
      <DeleteButton/>
    </ActionForm>}
  </>;
}

export function ProfileEditor({profile,media}:{profile:Profile;media:Record<"portrait"|"outdoors"|"resume",MediaOption[]>}) {
  const t = useTranslations();
  const [links,setLinks] = useState(profile.links.map((link,index) => ({...link,id:index})));
  const [nextId,setNextId] = useState(links.length);
  return <ActionForm action={writeProfile} className="editor" track>
    <div className="edit-grid">
      {languages.map((locale) => <section key={locale} className="form-section" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <h2>{t(locale === "fa" ? "persian" : "english")}</h2>
        {(["name","headline","role"] as const).map((field) => <label key={field}>{t(field)}
          <input required name={locale+"."+field} defaultValue={profile[locale][field]} maxLength={field === "name" ? 100 : 120}/></label>)}
        <label>{t("bio")}<textarea name={locale+".bio"} defaultValue={profile[locale].bio} maxLength={3000} rows={5} required/></label>
        <p className="form-note">{t("listHelp")}</p>
        {(["education","experience","certifications","interests","focus"] as const).map((field) => <label key={field}>
          {t(field === "focus" ? "learning" : field)}
          <textarea name={locale+"."+field} defaultValue={profile[locale][field].join("\n")} rows={3}/></label>)}
      </section>)}
    </div>
    <section className="form-section">
      <h2>{t("settings")}</h2>
      <div className="edit-grid">
        <label>{t("brand")}<input name="brand" defaultValue={profile.brand} required maxLength={70}/></label>
        <label>{t("stack")}<textarea name="tech" defaultValue={profile.tech.join("\n")} rows={4}/></label>
      </div>
    </section>
    <section className="form-section">
      <h2>{t("links")}</h2>
      {links.map(({id,label,url}) => <div className="link-row" key={id}>
        <label>{t("label")}<input name="linkLabel" required defaultValue={label} maxLength={60}/></label>
        <label>{t("url")}<input name="linkUrl" required type="url" dir="ltr" defaultValue={url}/></label>
        <button type="button" className="button secondary" onClick={(event) => {
          event.currentTarget.dispatchEvent(new Event("input",{bubbles:true}));
          setLinks(links.filter((item) => item.id !== id));
        }}>{t("remove")}</button>
      </div>)}
      <button className="button secondary" type="button" disabled={links.length >= 15} onClick={() => {
        setLinks([...links,{id:nextId,label:"",url:""}]);setNextId(nextId+1);
      }}>{t("addLink")}</button>
    </section>
    <section className="form-section">
      <h2>{t("profilePictures")}</h2>
      <MediaPicker name="portrait" label={t("portrait")} initial={media.portrait} max={1} accept="image/"/>
      <MediaPicker name="outdoors" label={t("outdoors")} initial={media.outdoors} max={1} accept="image/"/>
      <MediaPicker name="resume" label={t("resumeFile")} initial={media.resume} max={1} accept="application/pdf"/>
      <p className="form-note">{t("mediaPolicy")}</p>
    </section>
    <button className="button primary" type="submit">{t("save")}</button>
  </ActionForm>;
}
