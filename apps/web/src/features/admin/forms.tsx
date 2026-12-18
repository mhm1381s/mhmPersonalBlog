"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { useHydrated } from "@/components/controls";
import type { Result } from "./actions";

export function ActionForm({action,children,className="",track=false}:{
  action:(previous:Result,form:FormData)=>Promise<Result>;children:ReactNode;className?:string;track?:boolean;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const t = useTranslations();
  const [result,submit,pending] = useActionState(action,{});
  const [revision,setRevision] = useState(0);
  const [sent,setSent] = useState(0);
  const completed = useRef<Result | null>(null);
  useEffect(() => {
    if (!result.message || completed.current === result) return;
    completed.current = result;
    if (result.message === "saved") {
      if (result.href) router.push(result.href);
      else router.refresh();
    }
  },[result,router]);
  const needsGuard = track && revision > 0 && !pending && (revision !== sent || result.message !== "saved");
  useEffect(() => {
    if (!needsGuard) return;
    function leave(event:BeforeUnloadEvent) {event.preventDefault();event.returnValue = "";}
    function navigate(event:MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (target instanceof HTMLAnchorElement && target.target !== "_blank" && target.href !== location.href &&
        !event.ctrlKey && !event.metaKey && !event.shiftKey && !window.confirm(t("unsaved"))) {
        event.preventDefault();event.stopPropagation();
      }
    }
    addEventListener("beforeunload",leave);
    document.addEventListener("click",navigate,true);
    return () => {removeEventListener("beforeunload",leave);document.removeEventListener("click",navigate,true);};
  },[needsGuard,t]);
  return <form className={className} onSubmit={(event) => {
      event.preventDefault();
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      const data = new FormData(event.currentTarget,submitter);
      setSent(revision);
      startTransition(() => submit(data));
    }}
    onChange={() => {if (track) setRevision((current) => current+1);}} onInput={() => {if (track) setRevision((current) => current+1);}}
    aria-busy={pending}>
    <fieldset disabled={!hydrated || pending} className="form-fieldset">{children}</fieldset>
    {pending ? <p role="status" className="feedback">{t("saving")}</p> : result.message &&
      <p role={result.message === "saved" ? "status" : "alert"} className={"feedback "+(result.message === "saved" ? "success" : "failure")}>
        {t(result.message)}</p>}
  </form>;
}

export function DeleteButton({name="intent",value="delete"}:{name?:string;value?:string}) {
  const t = useTranslations();
  return <button className="button danger" type="submit" name={name} value={value}
    onClick={(event) => { if (!window.confirm(t("confirmDelete"))) event.preventDefault(); }}><Trash2 size={16}/>{t("delete")}</button>;
}
