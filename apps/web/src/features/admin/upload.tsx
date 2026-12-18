"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Upload as UploadIcon } from "lucide-react";
import { useHydrated } from "@/components/controls";

export function Upload({max}:{max:number}) {
  const t = useTranslations();
  const router = useRouter();
  const hydrated = useHydrated();
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress,setProgress] = useState<number|null>(null);
  const [message,setMessage] = useState<"saved"|"fileError"|"serverError"|"tooMany"|null>(null);
  return <form className="upload-form" onSubmit={(event) => {
    event.preventDefault();
    const file = fileInput.current?.files?.[0];
    if (!file || file.size > max) {setMessage("fileError");return;}
    const xhr = new XMLHttpRequest();
    const data = new FormData();
    data.append("file",file);
    setProgress(0);setMessage(null);
    xhr.open("POST","/api/admin/media");
    xhr.upload.onprogress = (change) => {if (change.lengthComputable) setProgress(Math.round(change.loaded/change.total*100));};
    xhr.onload = () => {
      setProgress(null);
      if (xhr.status === 201) {
        setMessage("saved");
        if (fileInput.current) fileInput.current.value = "";
        router.refresh();
      } else setMessage(xhr.status === 429 ? "tooMany" : xhr.status >= 500 ? "serverError" : "fileError");
    };
    xhr.onerror = () => {setProgress(null);setMessage("serverError");};
    xhr.send(data);
  }}>
    <label>{t("filename")}<input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.md" required disabled={!hydrated || progress !== null}/></label>
    <button className="button primary" type="submit" disabled={!hydrated || progress !== null}><UploadIcon size={16}/>{t("upload")}</button>
    {progress !== null && <label>{t("uploading")} {progress}%<progress max={100} value={progress}/></label>}
    {message && <p role={message === "saved" ? "status" : "alert"} className="feedback">{t(message)}</p>}
  </form>;
}
