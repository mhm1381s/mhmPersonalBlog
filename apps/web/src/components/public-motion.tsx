"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function PublicMotion() {
  const path = usePathname();
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    const article = document.querySelector<HTMLElement>('.detail[data-kind="articles"]');
    const hero = document.querySelector<HTMLElement>(".hero");
    const desktop = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (min-width:761px)",
    );
    const lights = hero?.querySelector<HTMLElement>(".aurora");
    const nav = document.querySelectorAll<HTMLAnchorElement>(".desktop-nav a");
    const sections = new Set<Element>();
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === hero)
            lights?.classList.toggle("running", entry.isIntersecting && navigator.hardwareConcurrency > 2);
          if (entry.isIntersecting) sections.add(entry.target);
          else sections.delete(entry.target);
        }
        const current = Array.from(sections)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0]
          ?.id.replace("-home", "");
        if (hero) {
          header?.classList.toggle("tracking", !!current);
          nav.forEach((link) =>
            link.classList.toggle(
              "active",
              current === "home" ? link.hasAttribute("aria-current") : link.pathname.endsWith("/" + current),
            ),
          );
        }
      },
      { rootMargin: "0px 0px -28% 0px" },
    );
    if (hero) document.querySelectorAll(".hero,.home-section[id]").forEach((el) => spy.observe(el));
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("entered");
          reveal.unobserve(entry.target);
        }
    });
    document.querySelectorAll(".item-card,.home-section .section-head").forEach((el) => reveal.observe(el));
    const headings = article?.querySelectorAll<HTMLElement>(".prose h2[id]");
    let frame = 0,
      pointer = 0;
    function scroll() {
      frame = 0;
      header?.classList.toggle("compact", window.scrollY > 80);
      if (!article) return;
      const rect = article.getBoundingClientRect();
      header?.style.setProperty(
        "--progress",
        String(Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)))),
      );
      let id = "";
      headings?.forEach((h) => {
        if (h.getBoundingClientRect().top < 150) id = h.id;
      });
      article
        .querySelectorAll(".contents a")
        .forEach((a) => a.classList.toggle("current", a.getAttribute("href") === "#" + id));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(scroll);
    }
    function move(e: PointerEvent) {
      if (!desktop.matches || navigator.hardwareConcurrency <= 2) return;
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(".item-card,.hero") : null;
      if (!el) return;
      cancelAnimationFrame(pointer);
      pointer = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect(),
          x = e.clientX - r.left,
          y = e.clientY - r.top;
        if (el === hero)
          lights?.style.setProperty(
            "translate",
            (x / r.width - 0.5) * 18 + "px " + (y / r.height - 0.5) * 18 + "px",
          );
        else {
          el.style.setProperty("--x", x + "px");
          el.style.setProperty("--y", y + "px");
        }
      });
    }
    function reset() {
      cancelAnimationFrame(pointer);
      lights?.style.removeProperty("translate");
    }
    scroll();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("pointermove", move);
    hero?.addEventListener("pointerleave", reset);
    return () => {
      reset();
      cancelAnimationFrame(frame);
      spy.disconnect();
      reveal.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("pointermove", move);
      hero?.removeEventListener("pointerleave", reset);
    };
  }, [path]);
  return null;
}
