"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PublicMotion() {
  const path = usePathname();
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    const article = document.querySelector<HTMLElement>('.detail[data-kind="articles"]');
    const hero = document.querySelector<HTMLElement>(".hero");
    const lights = hero?.querySelector<HTMLElement>(".aurora");
    const cursor = cursorRef.current;
    const desktop = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
    const nav = document.querySelectorAll<HTMLAnchorElement>(".desktop-nav a");
    const sections = new Set<Element>();
    // Pausing decorative motion is an optimization, not a precondition for animation.
    const visibility = new IntersectionObserver(([entry]) => {
      lights?.classList.toggle("is-offscreen", !entry.isIntersecting);
    });
    if (hero) visibility.observe(hero);
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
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
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("entered");
        reveal.unobserve(entry.target);
        rearm.observe(entry.target);
      }
    }, { rootMargin: "0px 0px -3% 0px" });
    // Rearm only after the element moves well outside the viewport.
    // This avoids flicker while the element is actually animating.
    const rearm = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) continue;
        entry.target.classList.remove("entered");
        rearm.unobserve(entry.target);
        reveal.observe(entry.target);
      }
    }, { rootMargin: "160px 120px" });
    // No initially-hidden class: content remains readable without JavaScript.
    const revealTargets = document.querySelectorAll(".site-main .item-card,.home-section .section-head,.stories-list li,.topic-bar,.home-section > .empty");
    revealTargets.forEach((el) => reveal.observe(el));

    const headings = article?.querySelectorAll<HTMLElement>(".prose h2[id]");
    let scrollFrame = 0, pointerFrame = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let active: HTMLElement | null = null;
    let lastTime = 0, showing = false;
    let target: Element | null = null;
    function scroll() {
      scrollFrame = 0;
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
      article.querySelectorAll(".contents a")
        .forEach((a) => a.classList.toggle("current", a.getAttribute("href") === "#" + id));
    }
    function scheduleScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll);
    }
    function resetInteraction() {
      if (active) {
        for (const prop of ["--x", "--y", "--tilt-x", "--tilt-y"]) active.style.removeProperty(prop);
        active = null;
      }
      lights?.style.removeProperty("translate");
    }
    function draw(time: number) {
      pointerFrame = 0;
      const elapsed = lastTime ? Math.min(50, time - lastTime) : 16;
      lastTime = time;
      const step = 1 - Math.exp(-elapsed / 45);
      x += (targetX - x) * step;
      y += (targetY - y) * step;
      cursor?.style.setProperty("transform", "translate3d(" + (x - 16) + "px," + (y - 16) + "px,0)");
      const el = target?.closest<HTMLElement>(".item-card,.hero") ?? null;
      if (active !== el) {
        resetInteraction();
        active = el;
      }
      if (el) {
        const rect = el.getBoundingClientRect();
        const dx = Math.max(0, Math.min(1, (targetX - rect.left) / Math.max(1, rect.width)));
        const dy = Math.max(0, Math.min(1, (targetY - rect.top) / Math.max(1, rect.height)));
        if (el === hero) lights?.style.setProperty("translate", (dx - 0.5) * 30 + "px " + (dy - 0.5) * 30 + "px");
        else {
          el.style.setProperty("--x", dx * rect.width + "px");
          el.style.setProperty("--y", dy * rect.height + "px");
          el.style.setProperty("--tilt-x", (0.5 - dy) * 5 + "deg");
          el.style.setProperty("--tilt-y", (dx - 0.5) * 5 + "deg");
        }
      }
      if (Math.abs(x - targetX) + Math.abs(y - targetY) > 0.3) pointerFrame = requestAnimationFrame(draw);
      else lastTime = 0;
    }
    function hide() {
      showing = false;
      lastTime = 0;
      cursor?.classList.remove("visible", "interactive", "pressed");
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      target = null;
      resetInteraction();
    }
    function move(e: PointerEvent) {
      if (!desktop.matches || e.pointerType !== "mouse" || !(e.target instanceof Element) ||
        e.target.closest("input,textarea,select,[contenteditable=true],dialog") || document.getSelection()?.type === "Range") {
        hide();
        return;
      }
      target = e.target;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!showing) {
        x = targetX; y = targetY;
        showing = true;
        cursor?.classList.add("visible");
      }
      cursor?.classList.toggle("interactive", !!target.closest("a,button:not(:disabled),summary,.item-card"));
      if (!pointerFrame) pointerFrame = requestAnimationFrame(draw);
    }
    function down(e: PointerEvent) {
      if (showing && e.pointerType === "mouse") cursor?.classList.add("pressed");
    }
    function up() { cursor?.classList.remove("pressed"); }
    function onVisibility() {
      lights?.classList.toggle("is-hidden", document.hidden);
      if (document.hidden) hide();
    }
    scroll();
    onVisibility();
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleScroll);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", hide);
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", onVisibility);
    desktop.addEventListener("change", hide);
    return () => {
      hide();
      cancelAnimationFrame(scrollFrame);
      spy.disconnect();
      visibility.disconnect();
      reveal.disconnect();
      rearm.disconnect();
      revealTargets.forEach((el) => el.classList.remove("entered"));
      lights?.classList.remove("is-offscreen", "is-hidden");
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleScroll);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", hide);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", onVisibility);
      desktop.removeEventListener("change", hide);
    };
  }, [path]);
  return <div ref={cursorRef} className="motion-cursor" aria-hidden="true" />;
}
