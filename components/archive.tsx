"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { categories, projects, type Category } from "@/lib/projects";
import { useSceneStore } from "@/lib/scene-store";
import { basePath } from "@/lib/site";
import { Arrow, TransitionLink, WaveImage } from "@/components/ui";

gsap.registerPlugin(Flip);

export function Archive() {
  const [filter, setFilter] = useState<Category>("All");
  const [view, setView] = useState<"grid" | "index">("grid");
  const [preview, setPreview] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const floating = useRef<HTMLDivElement>(null);
  const flip = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const oldHeight = useRef(0);
  const count = projects.filter((project) => filter === "All" || project.category === filter).length;
  const reduced = useSceneStore((state) => state.reducedMotion);

  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(window.location.search);
      const category = params.get("filter");
      setFilter(categories.find((item) => item === category) ?? "All");
      setView(params.get("view") === "index" ? "index" : "grid");
      setPreview(null);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useLayoutEffect(() => {
    const element = grid.current;
    if (!flip.current || !element) return;
    if (reduced) { flip.current = null; return; }
    const height = element.offsetHeight;
    element.style.height = `${oldHeight.current}px`;
    animation.current = Flip.from(flip.current, {
      duration: 0.6, ease: "power3.inOut", stagger: 0.025, absoluteOnLeave: true,
      onEnter: (elements) => gsap.fromTo(elements, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.35 }),
      onLeave: (elements) => gsap.to(elements, { opacity: 0, scale: 0.95, duration: 0.2 }),
      onComplete: () => { element.style.height = ""; },
    }).to(element, { height, duration: 0.6, ease: "power3.inOut" }, 0);
    flip.current = null;
    return () => { animation.current?.progress(1).kill(); element.style.height = ""; };
  }, [filter, view, reduced]);

  const capture = (nextFilter: Category, nextView: "grid" | "index") => {
    animation.current?.progress(1).kill();
    if (grid.current && !reduced) {
      grid.current.style.height = "";
      oldHeight.current = grid.current.offsetHeight;
      flip.current = Flip.getState(grid.current.querySelectorAll(".archive-card"));
    }
    setPreview(null);
    const url = new URL(window.location.href);
    if (nextFilter === "All") url.searchParams.delete("filter"); else url.searchParams.set("filter", nextFilter);
    if (nextView === "grid") url.searchParams.delete("view"); else url.searchParams.set("view", nextView);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  };

  const positionPreview = (x: number, y: number, immediate = false) => {
    const element = floating.current;
    if (!element || view !== "index") return;
    const position = {
      x: gsap.utils.clamp(12, Math.max(12, window.innerWidth - 312), x),
      y: gsap.utils.clamp(90, Math.max(90, window.innerHeight - 232), y),
    };
    gsap.to(element, { ...position, duration: immediate || reduced ? 0 : 0.25, ease: "power3.out", overwrite: true });
  };

  return <main id="main-content" className="archive-page section-pad" tabIndex={-1}>
    <div className="page-kicker mono"><span>Ideas made tangible.</span><span>Archive / 2025—2026</span></div>
    <div className="archive-title"><h1><span className="line-mask"><span data-line>SELECTED</span></span><span className="line-mask"><span data-line>WORK<span className="lime">.</span><sup>(06)</sup></span></span></h1><p>Different questions.<br />Unexpected answers.<br />A few things we’ve put into the world.</p></div>
    <div className="archive-controls"><div className="archive-filters" role="group" aria-label="Filter projects">{categories.map((category) => <button key={category} className={`filter-button mono ${filter === category ? "is-active" : ""}`} onClick={() => { if (filter !== category) { capture(category, view); setFilter(category); } }} aria-pressed={filter === category}>{category}{category === "All" && <sup>06</sup>}</button>)}</div><div className="view-controls" role="group" aria-label="Project view"><button aria-pressed={view === "grid"} className={view === "grid" ? "is-active" : ""} onClick={() => { if (view !== "grid") { capture(filter, "grid"); setView("grid"); } }}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 10h5v5h-5z" stroke="currentColor" /></svg><span className="mono">Grid</span></button><button aria-pressed={view === "index"} className={view === "index" ? "is-active" : ""} onClick={() => { if (view !== "index") { capture(filter, "index"); setView("index"); } }}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M0 2h16M0 8h16M0 14h16" stroke="currentColor" /></svg><span className="mono">Index</span></button></div></div>
    <div className={`archive-grid archive-${view}`} ref={grid} onPointerMove={(event) => positionPreview(event.clientX + 30, event.clientY - 100)} onPointerLeave={() => setPreview(null)}>
      {projects.map((project) => <TransitionLink key={project.slug} href={`/work/${project.slug}`} className="archive-card" data-flip-id={project.slug} style={{ display: filter === "All" || project.category === filter ? undefined : "none" }} data-cursor="View case" onPointerEnter={(event) => { positionPreview(event.clientX + 30, event.clientY - 100, true); setPreview(project.slug); }} onFocus={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); positionPreview(bounds.right - 320, bounds.top - 90, true); setPreview(project.slug); }} onBlur={() => setPreview(null)}>
        <span className="index-number mono">{project.number}</span>
        <div className="archive-art"><WaveImage src={`/images/${project.slug}-cover.webp`} alt={`${project.name}, ${project.subtitle}`} sizes="(max-width: 767px) 100vw, 50vw" /><span className="art-arrow"><Arrow diagonal /></span></div>
        <div className="archive-name"><h2>{project.name}</h2><p>{project.subtitle}</p></div><span className="archive-category mono">{project.category}</span><span className="archive-year mono">{project.year}</span><Arrow diagonal className="index-arrow" />
      </TransitionLink>)}
    </div>
    <div className="archive-end mono" aria-live="polite"><span>Showing {String(count).padStart(2, "0")} of 06 projects</span><span>Independent concepts. Real craft.</span></div>
    <div ref={floating} className={`index-preview ${view === "index" && preview ? "is-visible" : ""}`} aria-hidden="true">{preview && <Image src={`${basePath}/images/${preview}-cover.webp`} alt="" fill sizes="300px" />}</div>
    <div className="archive-bottom"><span className="mono">Have something in mind?</span><TransitionLink href="/studio#contact" className="text-link">Let’s make it happen <Arrow diagonal /></TransitionLink></div>
  </main>;
}
