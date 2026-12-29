"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Upload } from "./upload";

export type MediaOption = {id:string;filename:string;mime:string;altFa?:string;altEn?:string;width?:number|null;height?:number|null};

export function MediaPicker({name="media",label,initial,onSelection,accept,max=24}:{
  name?:string;label:string;initial:MediaOption[];onSelection?:(data:MediaOption[])=>void;accept?:"image/"|"application/pdf";max?:number;
}) {
  const t = useTranslations();
  const [items,setItems] = useState<MediaOption[]>(initial);
  const [opened,setOpened] = useState(false);
  const [results,setResults] = useState<MediaOption[]>([]);
  const [search,setSearch] = useState("");
  const [page,setPage] = useState(1);
  const [hasMore,setHasMore] = useState(false);
  const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const group = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setBusy(true);setError(false);
      try {
        const response = await fetch("/api/admin/media?"+new URLSearchParams({q:search,page:String(page)}),{signal:controller.signal});
        if (!response.ok) throw new Error("Media search failed");
        const data = await response.json() as {items:MediaOption[];hasMore:boolean};
        setResults(data.items);setHasMore(data.hasMore);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    },180);
    return () => {clearTimeout(timeout);controller.abort();};
  },[opened,search,page]);

  function change(next:MediaOption[]) {
    setItems(next);onSelection?.(next);
    opener.current?.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function move(index:number,delta:number) {
    const next = [...items];
    [next[index],next[index+delta]] = [next[index+delta],next[index]];
    change(next);
  }
  return <div className="media-picker" role="group" aria-labelledby={group}>
    <span id={group}>{label}</span>
    {items.map(({id,filename},index) => <div className="selected-media" key={id}>
      <input type="hidden" name={name} value={id}/>
      <bdi>{filename}</bdi>
      {max > 1 && <>
        <button type="button" className="icon-button" disabled={index === 0} onClick={() => move(index,-1)} aria-label={t("moveUp")}><ArrowUp size={16}/></button>
        <button type="button" className="icon-button" disabled={index+1 === items.length} onClick={() => move(index,1)} aria-label={t("moveDown")}><ArrowDown size={16}/></button>
      </>}
      <button type="button" className="icon-button" aria-label={t("remove")+" · "+filename} onClick={() => change(items.filter((item) => item.id !== id))}><X size={16}/></button>
    </div>)}
    <button ref={opener} className="button secondary" type="button" onClick={() => {setOpened(true);dialog.current?.showModal();}}>{t("choose")}</button>
    <dialog ref={dialog} className="picker-dialog" aria-label={label} onClose={() => {setOpened(false);opener.current?.focus();}}>
      <div className="section-head"><h2>{t("choose")}</h2><button className="icon-button" type="button" aria-label={t("close")} onClick={() => dialog.current?.close()}><X size={19}/></button></div>
      <label className="search-field"><Search size={16}/><span className="sr-only">{t("searchMedia")}</span>
        <input type="search" value={search} onChange={(event) => {setSearch(event.target.value);setPage(1);}} placeholder={t("searchMedia")}/>
      </label>
      <div className="picker-results" aria-busy={busy}>
        {error ? <p role="alert">{t("serverError")}</p> : !busy && !results.some(({mime}) => !accept || mime.startsWith(accept)) && <p>{t("noItems")}</p>}
        {results.filter(({mime}) => !accept || mime.startsWith(accept)).map((item) => {
          const selected = items.some(({id}) => id === item.id);
          return <button type="button" key={item.id} aria-pressed={selected} className="button secondary"
            disabled={!selected && max > 1 && items.length >= max}
            onClick={() => {
              change(selected ? items.filter(({id}) => id !== item.id) : max === 1 ? [item] : [...items,item]);
              if (max === 1) dialog.current?.close();
            }}><bdi>{item.filename}</bdi>{selected && <span aria-hidden="true">✓</span>}</button>;
        })}
      </div>
      {(hasMore || page>1) && <div className="pagination">
        <button className="button secondary" type="button" disabled={page===1 || busy} onClick={() => setPage(page-1)}>{t("previous")}</button>
        <button className="button secondary" type="button" disabled={!hasMore || busy} onClick={() => setPage(page+1)}>{t("next")}</button>
      </div>}
      {(max === 1 || items.length < max) && <details className="picker-upload">
        <summary>{t("upload")}</summary>
        <Upload max={4_000_000} accept={accept === "image/" ? "image/jpeg,image/png,image/webp" : accept}
          onUploaded={(item) => {
            if (accept && !item.mime.startsWith(accept)) return;
            change(max === 1 ? [item] : [...items,item].slice(0,max));
            dialog.current?.close();
          }}/>
      </details>}
      <button className="button primary" type="button" onClick={() => dialog.current?.close()}>{t("close")}</button>
    </dialog>
  </div>;
}
