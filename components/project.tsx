"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Project } from "@/lib/projects";
import { basePath } from "@/lib/site";
import { Arrow, TransitionLink } from "@/components/ui";

gsap.registerPlugin(ScrollTrigger);

export function ProjectDetail({ project, next }: { project: Project; next: Project }) {
  const hero = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLDivElement>(null);
  const [comparison, setComparison] = useState(50);
  useEffect(() => {
    setComparison(50);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(image.current, { yPercent: -7 }, { yPercent: 12, ease: "none", scrollTrigger: { trigger: hero.current, start: "top bottom", end: "bottom top", scrub: true } });
    });
    return () => media.revert();
  }, [project.slug]);

  return <main id="main-content" className="project-page" tabIndex={-1}>
    <header className="project-heading section-pad"><div className="page-kicker mono"><TransitionLink href="/work" className="text-link"><span>←</span> Back to archive</TransitionLink><span>Independent concept / {project.year}</span></div><div className="project-title"><h1><span className="line-mask"><span data-line>{project.name}</span></span></h1><span className="mono">/{project.number}<br />{project.category}</span></div><p className="project-subtitle">{project.subtitle}</p></header>
    <div className="project-hero" ref={hero}><div ref={image} className="project-hero-image"><Image src={`${basePath}/images/${project.slug}-cover.webp`} alt={`${project.name} — ${project.subtitle}`} fill priority sizes="100vw" /></div><span className="project-hero-label mono">KINETIX // LAB — {project.name} / Material study</span></div>
    <section className="project-overview section-pad"><div className="project-meta"><span className="mono">Scope of work</span><ul>{project.services.map((item) => <li key={item}>{item}</li>)}</ul><span className="mono project-status">Self-initiated concept<br />Not commissioned client work</span></div><div className="project-story"><span className="mono">The idea</span><h2 data-reveal>{project.overview}</h2><div className="project-story-columns"><div><h3>The question</h3><p>{project.challenge}</p></div><div><h3>Our approach</h3><p>{project.approach}</p></div></div></div></section>
    <section className="project-metrics section-pad" aria-label="Project in numbers">{project.metrics.map((metric) => <div key={metric.label} data-reveal><span>{metric.value}</span><p className="mono">{metric.label}</p></div>)}</section>
    <section className="project-gallery section-pad"><div className="gallery-wide" data-reveal><Image src={`${basePath}/images/${project.slug}-detail.webp`} alt={`Close-up material and geometry study for ${project.name}`} fill sizes="100vw" /></div><div className="gallery-caption mono"><span>01 / A closer look</span><span>Form follows curiosity.</span></div></section>
    <section className="comparison-section section-pad"><div className="comparison-heading"><span className="mono">02 / Under the surface</span><h2>FROM STRUCTURE<br />TO SENSATION.</h2><p>Slide between the construction and the finished material. Same geometry. A different feeling.</p></div><div className="comparison" style={{ "--comparison": `${comparison}%` } as React.CSSProperties}>
      <div className="comparison-before" style={{ clipPath: `inset(0 0 0 ${comparison}%)` }}><Image src={`${basePath}/images/${project.slug}-before.webp`} alt={`${project.name} wireframe construction`} fill sizes="(max-width: 767px) 100vw, 65vw" /><span className="comparison-badge after mono">Structure</span></div>
      <div className="comparison-after" style={{ clipPath: `inset(0 ${100 - comparison}% 0 0)` }}><Image src={`${basePath}/images/${project.slug}-after.webp`} alt={`${project.name} final shaded material`} fill sizes="(max-width: 767px) 100vw, 65vw" /><span className="comparison-badge before mono">Material</span></div>
      <div className="comparison-divider"><span>← →</span></div>
      <label htmlFor={`compare-${project.slug}`} className="sr-only">Compare final material and wireframe construction</label><input id={`compare-${project.slug}`} type="range" min="0" max="100" value={comparison} onChange={(event) => setComparison(Number(event.target.value))} aria-valuetext={`${comparison}% material, ${100 - comparison}% wireframe`} />
    </div><div className="comparison-hint mono"><span>Drag to compare / Use arrow keys</span><span>{String(comparison).padStart(2, "0")}% material</span></div></section>
    <section className="project-outcome section-pad"><span className="mono">The outcome</span><p data-reveal>{project.outcome}</p><TransitionLink href="/studio#contact" className="text-link">Imagine what we could make together <Arrow diagonal /></TransitionLink></section>
    <TransitionLink href={`/work/${next.slug}`} className="next-project" data-cursor="Next case"><Image src={`${basePath}/images/${next.slug}-cover.webp`} alt="" fill sizes="100vw" /><div className="next-project-content"><span className="mono">Next project / {next.number}</span><div><h2>{next.name}</h2><Arrow diagonal /></div><p>{next.subtitle}</p></div></TransitionLink>
  </main>;
}
