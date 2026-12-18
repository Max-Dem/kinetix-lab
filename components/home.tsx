"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "@/lib/projects";
import { useSceneStore } from "@/lib/scene-store";
import { basePath } from "@/lib/site";
import { Arrow, Magnetic, Mark, SectionHeading, TransitionLink, WaveImage } from "@/components/ui";

gsap.registerPlugin(ScrollTrigger);

const services = [
  { name: "Creative Direction", detail: "The idea before the pixels. Strategy, identity and art direction with a clear point of view.", tags: "Strategy / Identity / Art direction", project: "form" },
  { name: "WebGL & 3D", detail: "Digital objects with a physical presence. Real-time experiences, procedural worlds and material exploration.", tags: "Experiential / Interactive / Generative", project: "aether" },
  { name: "Motion Systems", detail: "A rhythm, not just an animation. Motion languages that give brands a recognizable way to move.", tags: "Animation / Systems / Film", project: "flux" },
];

export function Home() {
  const showcase = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [service, setService] = useState(0);
  const speed = useSceneStore((state) => state.speed);
  const reduced = useSceneStore((state) => state.reducedMotion);
  const paused = speed === 0;
  const unavailable = useSceneStore((state) => state.unavailable);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(min-width: 900px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)", () => {
      const rail = track.current;
      const section = showcase.current;
      if (!rail || !section) return;
      const cards = rail.querySelectorAll(".showcase-card");
      const skew = gsap.quickTo(cards, "skewX", { duration: 0.4, ease: "power3.out" });
      const distance = () => Math.max(0, rail.scrollWidth - section.clientWidth + 2 * parseFloat(getComputedStyle(section).paddingLeft));
      const tween = gsap.to(rail, {
        x: () => -distance(), ease: "none",
        scrollTrigger: {
          trigger: section, start: () => `top ${getComputedStyle(document.documentElement).getPropertyValue("--header-height").trim()}`,
          end: () => "+=" + distance(), pin: true, scrub: 0.9, invalidateOnRefresh: true,
          onUpdate: (self) => skew(gsap.utils.clamp(-3, 3, self.getVelocity() / -650)),
          onScrubComplete: () => skew(0),
          onLeave: () => skew(0), onLeaveBack: () => skew(0),
        },
      });
      const focus = (event: FocusEvent) => {
        const card = event.target instanceof Element ? event.target.closest<HTMLElement>(".showcase-card, .showcase-end") : null;
        const trigger = tween.scrollTrigger;
        if (!card || !trigger || !distance()) return;
        section.scrollLeft = 0;
        const progress = gsap.utils.clamp(0, 1, card.offsetLeft / distance());
        window.scrollTo({ top: trigger.start + progress * (trigger.end - trigger.start), behavior: "instant" });
        tween.progress(progress);
      };
      rail.addEventListener("focusin", focus);
      return () => { rail.removeEventListener("focusin", focus); skew.tween.kill(); };
    });
    return () => media.revert();
  }, []);

  const toggleMotion = () => useSceneStore.getState().setControls({ speed: paused ? 0.45 : 0 });

  return <main id="main-content" tabIndex={-1}>
    <section className="hero">
      <div className="hero-top mono"><span>Independent design &<br />creative technology studio</span><span className="hero-top-right">Where bold ideas<br />take a different shape.</span></div>
      <div className="hero-title-wrap"><h1 className="hero-title"><span className="line-mask"><span data-line>BEYOND</span></span><span className="line-mask"><span data-line>THE ORDINARY<span className="hero-period">.</span></span></span></h1></div>
      <div className="object-caption mono"><span className="crosshair">+</span><span>Fig. 001 — A state of flux<br />Procedural chrome / Live render</span><span className="object-rule" /></div>
      <div className="hero-bottom">
        <p>We shape identities, digital experiences<br className="desktop-break" /> and 3D worlds that refuse to blend in.</p>
        <Magnetic><TransitionLink href="/work" className="button button-lime" data-cursor="Explore">Explore our work <Arrow diagonal /></TransitionLink></Magnetic>
        <div className="hero-scroll mono"><span>Scroll to explore</span><span className="scroll-line" /><span>↓</span></div>
      </div>
      <div className="scene-toolbar mono"><span><span className="live-dot" />{unavailable ? "Static mode" : "Real-time experiment"}</span><button onClick={toggleMotion} disabled={unavailable || reduced} aria-pressed={paused || reduced} aria-label={reduced ? "Reduced motion enabled" : paused ? "Play sculpture animation" : "Pause sculpture animation"}>{reduced ? "Reduced motion" : paused ? "Play ↗" : "Pause Ⅱ"}</button><span>No sound. Just form.</span></div>
    </section>

    <div className="discipline-marquee" aria-label="Creative direction, digital experiences and 3D motion"><div className="marquee-track" aria-hidden="true">{Array.from({ length: 4 }, (_, i) => <span key={i}>CREATIVE DIRECTION <Mark /> DIGITAL EXPERIENCES <Mark /> 3D & MOTION <Mark /></span>)}</div></div>

    <section ref={showcase} className="showcase section-pad">
      <SectionHeading number="01" title="Selected work"><TransitionLink href="/work" className="text-link">View archive <span className="mono">(06)</span><Arrow diagonal /></TransitionLink></SectionHeading>
      <div ref={track} className="showcase-track">
        {projects.slice(0, 3).map((project) => <TransitionLink key={project.slug} href={`/work/${project.slug}`} className="showcase-card" data-cursor="View case">
          <div className="showcase-art"><WaveImage src={`/images/${project.slug}-cover.webp`} alt={`${project.name}: ${project.subtitle}`} /><span className="art-index mono">{project.number} / 06</span><span className="art-arrow"><Arrow diagonal /></span></div>
          <div className="project-caption"><div><h3>{project.name}</h3><p>{project.subtitle}</p></div><span className="mono">{project.category}<br />{project.year}</span></div>
        </TransitionLink>)}
        <TransitionLink href="/work" className="showcase-end" data-cursor="Archive"><span className="mono">There’s more to explore.</span><Arrow diagonal /><span>All work <sup>06</sup></span></TransitionLink>
      </div>
      <div className="showcase-note mono"><span>Selected experiments / 2025—2026</span><span>Concepts with a point of view.</span></div>
    </section>

    <section className="intro-section section-pad">
      <span className="mono intro-label">Different disciplines.<br />One curious mind.</span>
      <p data-reveal>Somewhere between<br />design and technology,<br /><span>the unexpected happens.</span></p>
      <TransitionLink href="/studio" className="text-link">Inside the studio <Arrow diagonal /></TransitionLink>
    </section>

    <section className="services-section section-pad" onMouseLeave={() => useSceneStore.getState().setControls({ service: -1 })}>
      <SectionHeading number="02" title="What moves us" />
      <div className="services-layout"><div className="service-preview">
        {services.map((item, i) => <div key={item.name} className={`service-preview-image ${service === i ? "is-active" : ""}`} aria-hidden={service !== i}><Image src={`${basePath}/images/${item.project}-detail.webp`} alt={`${item.name} material study`} fill sizes="(max-width: 767px) 85vw, 28vw" /></div>)}
        <span className="service-preview-label mono">Play with perspective.</span>
      </div><div className="services-list">{services.map((item, i) => <div key={item.name} className={`service-row ${service === i ? "is-active" : ""}`}>
        <button onPointerEnter={() => { setService(i); useSceneStore.getState().setControls({ service: i }); }} onFocus={() => { setService(i); useSceneStore.getState().setControls({ service: i }); }} onClick={() => { setService(i); useSceneStore.getState().setControls({ service: i }); }} aria-expanded={service === i} aria-controls={`service-${i}`}><span className="mono">0{i + 1} /</span><span className="service-name">{item.name}</span><Arrow diagonal /></button>
        <div id={`service-${i}`} className="service-detail" aria-hidden={service !== i}><div><p>{item.detail}</p><span className="mono">{item.tags}</span></div></div>
      </div>)}</div></div>
    </section>
    <section className="studio-strip section-pad"><Mark /><p>Good things happen<br />when curious minds collide.</p><Magnetic><TransitionLink href="/studio#playground" className="button button-outline">Enter the lab <Arrow diagonal /></TransitionLink></Magnetic><span className="mono">Less expected.<br />More Kinetix.</span></section>
  </main>;
}
