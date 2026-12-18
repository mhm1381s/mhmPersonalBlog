"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

export type Slide = {id:string;alt:string;width:number;height:number};

export function Lightbox({slides}:{slides:Slide[]}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [index,setIndex] = useState(0);
  const t = useTranslations();
  const rtl = useLocale() === "fa";
  const current = slides[index];
  if (!current) return null;
  function step(delta:number) { setIndex((previous) => (previous + delta + slides.length) % slides.length); }
  return <>
    <div className="photo-grid">
      {slides.map((slide,i) => <button key={slide.id} type="button" aria-label={t("open")+" · "+slide.alt}
        onClick={(event) => {opener.current = event.currentTarget; setIndex(i); dialog.current?.showModal();}}>
        <Image src={"/api/media/"+slide.id} alt={slide.alt} width={slide.width} height={slide.height} sizes="(max-width: 760px) 50vw, 390px"/>
        <span className="photo-expand" aria-hidden="true"><Maximize size={17}/></span>
      </button>)}
    </div>
    <dialog ref={dialog} className="lightbox" aria-label={t("photos")} onClose={() => opener.current?.focus()}
      onKeyDown={(event) => {
        if (slides.length < 2) return;
        if (event.key === "ArrowRight") step(rtl ? -1 : 1);
        if (event.key === "ArrowLeft") step(rtl ? 1 : -1);
      }}>
      <div className="lightbox-bar"><button type="button" className="icon-button" aria-label={t("close")} onClick={() => dialog.current?.close()}><X size={21}/></button>
        {slides.length > 1 && <div>
          <button type="button" className="icon-button" aria-label={t("previous")} onClick={() => step(-1)}>{rtl ? <ChevronRight/> : <ChevronLeft/>}</button>
          <button type="button" className="icon-button" aria-label={t("next")} onClick={() => step(1)}>{rtl ? <ChevronLeft/> : <ChevronRight/>}</button>
        </div>}
      </div>
      <figure><Image src={"/api/media/"+current.id} alt={current.alt} width={current.width} height={current.height} sizes="(max-width: 920px) 95vw, 880px"/>
        <figcaption aria-live="polite">{current.alt}</figcaption></figure>
    </dialog>
  </>;
}
