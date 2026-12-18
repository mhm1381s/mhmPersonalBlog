"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Upload as UploadIcon } from "lucide-react";
import { useHydrated } from "@/components/controls";

type UploadResult = {id:string;filename:string;mime:string};

export function Upload({max,onUploaded,accept}:{max:number;onUploaded?:(file:UploadResult)=>void;accept?:string}) {
  const t = useTranslations();
  const router = useRouter();
  const hydrated = useHydrated();
  const fileInput = useRef<HTMLInputElement>(null);
  const captionFa = useRef<HTMLInputElement>(null);
  const captionEn = useRef<HTMLInputElement>(null);
  const [progress,setProgress] = useState<number|null>(null);
  const [message,setMessage] = useState<"saved"|"fileError"|"serverError"|"tooMany"|null>(null);
  function submit() {
    const file = fileInput.current?.files?.[0];
    if (!file || file.size > max) {setMessage("fileError");return;}
    const xhr = new XMLHttpRequest();
    const data = new FormData();
    data.append("file",file);
    data.append("altFa",captionFa.current?.value ?? "");
    data.append("altEn",captionEn.current?.value ?? "");
    setProgress(0);setMessage(null);
    xhr.open("POST","/api/admin/media");
    xhr.upload.onprogress = (change) => {if (change.lengthComputable) setProgress(Math.round(change.loaded/change.total*100));};
    xhr.onload = () => {
      setProgress(null);
      if (xhr.status === 201) {
        setMessage("saved");
        if (fileInput.current) fileInput.current.value = "";
        if (captionFa.current) captionFa.current.value = "";
        if (captionEn.current) captionEn.current.value = "";
        if (onUploaded) onUploaded(JSON.parse(xhr.responseText) as UploadResult);
        else router.refresh();
      } else setMessage(xhr.status === 429 ? "tooMany" : xhr.status >= 500 ? "serverError" : "fileError");
    };
    xhr.onerror = () => {setProgress(null);setMessage("serverError");};
    xhr.send(data);
  }
  const fields = <>
    <label>{t("filename")}<input ref={fileInput} type="file" accept={accept ?? ".jpg,.jpeg,.png,.webp,.pdf,.txt,.md"} required={!onUploaded} disabled={!hydrated || progress !== null}/></label>
    <div className="upload-captions">
      <label>{t("mediaCaptionFa")}<input ref={captionFa} maxLength={280} dir="rtl"/></label>
      <label>{t("mediaCaptionEn")}<input ref={captionEn} maxLength={280} dir="ltr"/></label>
    </div>
    <button className="button primary" type={onUploaded ? "button" : "submit"} onClick={onUploaded ? submit : undefined} disabled={!hydrated || progress !== null}><UploadIcon size={16}/>{t("upload")}</button>
    {progress !== null && <label>{t("uploading")} {progress}%<progress max={100} value={progress}/></label>}
    {message && <p role={message === "saved" ? "status" : "alert"} className="feedback">{t(message)}</p>}
  </>;
  return onUploaded ? <div className="upload-form">{fields}</div> :
    <form className="upload-form" onSubmit={(event) => {event.preventDefault();submit();}}>{fields}</form>;
}
