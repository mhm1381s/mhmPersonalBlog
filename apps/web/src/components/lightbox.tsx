"use client";
import Image from "next/image";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Maximize, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

export type Slide = { id: string; alt: string; width: number; height: number };

const Open = createContext<(id: string, button: HTMLButtonElement) => void>(() => {});

export function InlineFigure({ slide, caption }: { slide: Slide; caption?: string }) {
  const open = useContext(Open);
  const t = useTranslations();
  return (
    <figure className="inline-figure">
      <button
        type="button"
        aria-label={t("open") + " · " + slide.alt}
        onClick={(e) => open(slide.id, e.currentTarget)}
      >
        <Image
          src={"/api/media/" + slide.id}
          alt={slide.alt}
          width={slide.width}
          height={slide.height}
          sizes="(max-width:860px) 95vw, 810px"
        />
        <span className="photo-expand">
          <Maximize size={17} />
        </span>
      </button>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function Lightbox({ slides, children }: { slides: Slide[]; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const t = useTranslations();
  const rtl = useLocale() === "fa";
  const current = index === null ? undefined : slides[index];
  if (!slides.length) return children ?? null;
  function step(delta: number) {
    setIndex((previous) => ((previous ?? 0) + delta + slides.length) % slides.length);
  }
  return (
    <Open.Provider
      value={(id, button) => {
        opener.current = button;
        setIndex(slides.findIndex((s) => s.id === id));
        dialog.current?.showModal();
      }}
    >
      {children ?? (
        <div className="photo-grid">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-label={t("open") + " · " + slide.alt}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setIndex(i);
                dialog.current?.showModal();
              }}
            >
              <Image
                src={"/api/media/" + slide.id}
                alt={slide.alt}
                width={slide.width}
                height={slide.height}
                sizes="(max-width: 760px) 50vw, 390px"
              />
              <span className="photo-expand" aria-hidden="true">
                <Maximize size={17} />
              </span>
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={t("photos")}
        onClose={() => {
          setIndex(null);
          opener.current?.focus();
        }}
        onKeyDown={(event) => {
          if (slides.length < 2) return;
          if (event.key === "ArrowRight") step(rtl ? -1 : 1);
          if (event.key === "ArrowLeft") step(rtl ? 1 : -1);
        }}
      >
        <div className="lightbox-bar">
          <button
            type="button"
            className="icon-button"
            aria-label={t("close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
          {slides.length > 1 && (
            <div>
              <button
                type="button"
                className="icon-button"
                aria-label={t("previous")}
                onClick={() => step(-1)}
              >
                {rtl ? <ChevronRight /> : <ChevronLeft />}
              </button>
              <button type="button" className="icon-button" aria-label={t("next")} onClick={() => step(1)}>
                {rtl ? <ChevronLeft /> : <ChevronRight />}
              </button>
            </div>
          )}
        </div>
        {current && (
          <figure>
            <Image
              src={"/api/media/" + current.id}
              alt={current.alt}
              width={current.width}
              height={current.height}
              sizes="(max-width: 920px) 95vw, 880px"
            />
            <figcaption aria-live="polite">{current.alt}</figcaption>
          </figure>
        )}
      </dialog>
    </Open.Provider>
  );
}
