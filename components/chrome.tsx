"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { Arrow, Magnetic, Mark, TransitionLink } from "@/components/ui";
import { useSceneStore } from "@/lib/scene-store";
import { useTransitionNavigation } from "@/components/experience";

export function Header() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { setMenuOpen } = useTransitionNavigation();
  const [time, setTime] = useState("UTC");
  useEffect(() => {
    setMenuOpen(open);
    return () => setMenuOpen(false);
  }, [open, setMenuOpen]);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 601px)");
    const close = () => { if (query.matches) dialog.current?.close(); };
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, []);
  useEffect(() => {
    const update = () => setTime(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date()) + " UTC");
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    setOpen(false);
    dialog.current?.close();
  }, [pathname]);
  const toggle = () => {
    if (dialog.current?.open) { dialog.current.close(); setOpen(false); }
    else { dialog.current?.showModal(); setOpen(true); }
  };
  return <>
    <header className="site-header">
      <TransitionLink href="/" className="wordmark" aria-label="KINETIX LAB home" data-cursor="Home"><Mark /><span>KINETIX<span className="wordmark-lab">{" // LAB"}</span><sup>®</sup></span></TransitionLink>
      <div className="header-coordinate mono"><span className="live-dot" />Independent by design.<span className="header-time">{time}</span></div>
      <nav className="desktop-nav" aria-label="Main navigation">
        <TransitionLink href="/work" className={pathname.startsWith("/work") ? "active" : ""} aria-current={pathname.startsWith("/work") ? "page" : undefined}>Work <sup>06</sup></TransitionLink>
        <TransitionLink href="/studio" className={pathname === "/studio" ? "active" : ""} aria-current={pathname === "/studio" ? "page" : undefined}>Studio</TransitionLink>
        <Magnetic><TransitionLink href="/studio#contact" className="button button-outline">Let’s talk <Arrow diagonal /></TransitionLink></Magnetic>
      </nav>
      <button ref={menuButton} className="mobile-menu-button mono" aria-expanded={open} aria-controls="mobile-navigation" onClick={toggle}>Menu <span>+</span></button>
    </header>
    <dialog ref={dialog} id="mobile-navigation" className="mobile-navigation" aria-label="Main menu" data-lenis-prevent onClose={() => setOpen(false)}>
      <div className="mobile-menu-top"><span className="mono">KINETIX // LAB</span><button onClick={toggle} className="button button-outline">Close ×</button></div>
      <nav aria-label="Mobile navigation">
        <TransitionLink href="/" onClick={() => { dialog.current?.close(); setOpen(false); }}>Home <Arrow diagonal /></TransitionLink>
        <TransitionLink href="/work" onClick={() => { dialog.current?.close(); setOpen(false); }}>Work <Arrow diagonal /></TransitionLink>
        <TransitionLink href="/studio" onClick={() => { dialog.current?.close(); setOpen(false); }}>Studio <Arrow diagonal /></TransitionLink>
        <TransitionLink href="/studio#contact" onClick={() => { dialog.current?.close(); setOpen(false); }}>Let’s talk <Arrow diagonal /></TransitionLink>
      </nav>
      <p className="mono">Independent minds. Shared momentum.</p>
    </dialog>
  </>;
}

export function Preloader({ onComplete }: { onComplete: () => void }) {
  const overlay = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const skipIntro = useRef<() => void>(() => {});
  const callback = useRef(onComplete);
  useEffect(() => { callback.current = onComplete; }, [onComplete]);
  useEffect(() => {
    let fontsReady = false;
    let finished = false;
    let progressValue = 0;
    const start = performance.now();
    let exit: gsap.core.Timeline | undefined;
    document.fonts.ready.then(() => { fontsReady = true; });
    const tick = () => {
      const elapsed = performance.now() - start;
      const ready = useSceneStore.getState().ready && fontsReady;
      const target = ready && elapsed > (useSceneStore.getState().reducedMotion ? 0 : 1150) ? 100 : Math.min(92, elapsed / 18);
      progressValue += (target - progressValue) * 0.11;
      if (counter.current) counter.current.textContent = String(Math.floor(progressValue)).padStart(3, "0");
      if (progress.current) progress.current.style.transform = `scaleX(${progressValue / 100})`;
      if (progressValue > 99.5 && !finished) {
        finished = true;
        gsap.ticker.remove(tick);
        if (counter.current) counter.current.textContent = "100";
        exit = gsap.timeline({ onComplete: () => { if (overlay.current) overlay.current.style.display = "none"; callback.current(); } });
        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.85;
        exit.to(".preloader-content", { opacity: 0, duration: duration * 0.3 })
          .to(".preloader-panel:first-child", { yPercent: -101, duration, ease: "kinetix" }, 0.12)
          .to(".preloader-panel:nth-child(2)", { yPercent: 101, duration, ease: "kinetix" }, 0.12);
      }
    };
    skipIntro.current = () => {
      if (finished) return;
      finished = true;
      gsap.ticker.remove(tick);
      exit?.kill();
      if (overlay.current) overlay.current.style.display = "none";
      callback.current();
    };
    const timeout = setTimeout(() => skipIntro.current(), 7000);
    gsap.ticker.add(tick);
    return () => { clearTimeout(timeout); gsap.ticker.remove(tick); exit?.kill(); };
  }, []);
  return <div ref={overlay} className="preloader" aria-label="Loading the experience">
    <div className="preloader-panel" /><div className="preloader-panel" />
    <div className="preloader-content"><div className="preloader-top mono"><span>KINETIX // LAB</span><button onClick={() => skipIntro.current()}>Skip intro <Arrow /></button></div>
      <div className="preloader-center"><Mark /><span className="mono">A different state of matter.</span></div>
      <div className="preloader-bottom"><span className="mono">Initializing experience</span><span className="preloader-count" ref={counter}>000</span><div className="preloader-progress" ref={progress} /></div>
    </div>
  </div>;
}

export function Cursor() {
  const cursor = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const reduced = useSceneStore((state) => state.reducedMotion);
  useEffect(() => {
    const element = cursor.current;
    if (!element || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    gsap.set(element, { xPercent: -50, yPercent: -50 });
    const x = gsap.quickTo(element, "x", { duration: 0.18, ease: "power3.out" });
    const y = gsap.quickTo(element, "y", { duration: 0.18, ease: "power3.out" });
    const move = (event: PointerEvent) => { x(event.clientX); y(event.clientY); element.style.opacity = "1"; };
    const over = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest("[data-cursor], a, button, input, textarea, select") : null;
      element.dataset.active = String(Boolean(target));
      if (label.current) label.current.textContent = target?.getAttribute("data-cursor") || "";
      element.dataset.label = String(Boolean(target?.getAttribute("data-cursor")));
    };
    const leave = () => { element.style.opacity = "0"; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerover", over); document.removeEventListener("pointerleave", leave); x.tween.kill(); y.tween.kill(); leave(); };
  }, [reduced]);
  return <div ref={cursor} className="custom-cursor" aria-hidden="true"><span ref={label} /></div>;
}

export function Footer({ onBackToTop }: { onBackToTop: () => void }) {
  return <footer className="site-footer">
    <div className="footer-top mono"><span><span className="live-dot" />Open to good conversations.</span><span>Independent design & digital experiences</span></div>
    <TransitionLink href="/studio#contact" className="footer-cta" data-cursor="Let’s talk"><span>HAVE A GOOD<br />FEELING?</span><Arrow diagonal /></TransitionLink>
    <div className="footer-bottom"><TransitionLink href="/" className="wordmark"><Mark /><span>KINETIX // LAB</span></TransitionLink><span className="mono">© {new Date().getFullYear()} Kinetix Lab. A concept studio.</span><button className="back-top mono" onClick={onBackToTop}>Back to top <Arrow diagonal /></button></div>
  </footer>;
}
