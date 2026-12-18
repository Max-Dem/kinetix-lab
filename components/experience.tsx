"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Component, createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import { useSceneStore } from "@/lib/scene-store";
import { basePath } from "@/lib/site";
import { Cursor, Footer, Header, Preloader } from "@/components/chrome";

gsap.registerPlugin(ScrollTrigger, CustomEase);
CustomEase.create("kinetix", "0.76, 0, 0.24, 1");
const Scene = dynamic(() => import("@/components/scene"), { ssr: false });
const NavigationContext = createContext<{ navigate: (href: string) => void; setMenuOpen: (open: boolean) => void }>({ navigate: () => {}, setMenuOpen: () => {} });
export const useTransitionNavigation = () => useContext(NavigationContext);

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { useSceneStore.getState().setUnavailable(); }
  render() {
    return this.state.failed ? <div className="scene-fallback" aria-hidden="true"><span /></div> : this.props.children;
  }
}

export function Experience({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const transition = useRef<HTMLDivElement>(null);
  const smooth = useRef<Lenis | null>(null);
  const navigating = useRef(false);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [booted, setBooted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const unlocked = useRef(false);
  const pendingHash = useRef("");
  const reduced = useSceneStore((state) => state.reducedMotion);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => useSceneStore.getState().setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.25, anchors: { offset: -100 } });
    smooth.current = lenis;
    if (!unlocked.current || navigating.current) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      smooth.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    unlocked.current = booted && !menuOpen;
    if (unlocked.current) {
      if (!navigating.current) smooth.current?.start();
      return;
    }
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    smooth.current?.stop();
    return () => { document.documentElement.style.overflow = previousOverflow; };
  }, [booted, menuOpen, reduced]);

  useEffect(() => {
    useSceneStore.getState().setMode(pathname === "/" ? "home" : pathname === "/studio" ? "studio" : pathname === "/work" ? "work" : "project");
  }, [pathname]);

  useEffect(() => {
    if (!booted) return;
    const routeNavigation = navigating.current;
    timeline.current?.kill();
    const context = gsap.context(() => {
      gsap.to(transition.current, {
        scaleY: 0, transformOrigin: "top", duration: reduced ? 0 : 0.65, ease: "kinetix",
        onComplete: () => { navigating.current = false; if (unlocked.current) smooth.current?.start(); },
      });
      const lines = document.querySelectorAll("[data-line]");
      if (lines.length) gsap.fromTo(lines, { yPercent: reduced ? 0 : 110, opacity: reduced ? 1 : 0 }, {
        yPercent: 0, opacity: 1, duration: reduced ? 0 : 1.1, stagger: reduced ? 0 : 0.09, ease: "power4.out", delay: reduced ? 0 : 0.15,
      });
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => {
        gsap.fromTo(element, { y: reduced ? 0 : 45, opacity: reduced ? 1 : 0 }, {
          y: 0, opacity: 1, duration: reduced ? 0 : 0.85, ease: "power3.out",
          scrollTrigger: reduced ? undefined : { trigger: element, start: "top 93%", once: true },
        });
      });
    });
    if (routeNavigation) {
      const anchor = pendingHash.current ? document.getElementById(decodeURIComponent(pendingHash.current.slice(1))) : null;
      const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) + 20;
      const top = anchor ? Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - offset) : 0;
      smooth.current?.scrollTo(top, { immediate: true, force: true });
      window.scrollTo(0, top);
      pendingHash.current = "";
      document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
    }
    let frame = 0;
    let active = true;
    const refresh = () => {
      if (!active || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        smooth.current?.resize();
        ScrollTrigger.refresh();
      });
    };
    const resize = new ResizeObserver(refresh);
    const main = document.querySelector("main");
    if (main) resize.observe(main);
    window.addEventListener("kinetix:image", refresh);
    document.fonts.ready.then(refresh);
    refresh();
    return () => {
      active = false;
      resize.disconnect();
      window.removeEventListener("kinetix:image", refresh);
      cancelAnimationFrame(frame);
      context.revert();
    };
  }, [pathname, booted, reduced]);

  useEffect(() => () => { timeline.current?.kill(); }, []);

  const navigate = useCallback((href: string) => {
    const target = new URL(href, window.location.href);
    if (basePath && target.pathname !== basePath && !target.pathname.startsWith(`${basePath}/`)) target.pathname = basePath + target.pathname;
    if (navigating.current) return;
    if (target.pathname.replace(/\/$/, "") === `${basePath}${pathname}`.replace(/\/$/, "")) {
      if (target.search !== window.location.search) {
        router.push(href, { scroll: false });
        return;
      }
      const anchor = target.hash ? document.getElementById(decodeURIComponent(target.hash.slice(1))) : null;
      const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) + 20;
      const top = anchor ? Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - offset) : 0;
      if (smooth.current) smooth.current.scrollTo(top);
      else window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
      window.history.replaceState(window.history.state, "", target.pathname + target.search + target.hash);
      return;
    }
    navigating.current = true;
    pendingHash.current = target.hash;
    smooth.current?.stop();
    timeline.current?.kill();
    timeline.current = gsap.timeline().set(transition.current, { transformOrigin: "bottom" }).to(transition.current, {
      scaleY: 1, duration: reduced ? 0 : 0.55, ease: "kinetix",
      onComplete: () => router.push(href, { scroll: false }),
    });
  }, [pathname, router, reduced]);

  return (
    <NavigationContext.Provider value={{ navigate, setMenuOpen }}>
      <div className={`scene-layer scene-${pathname === "/studio" ? "studio" : pathname === "/" ? "home" : "hidden"}`} aria-hidden="true">
        <SceneBoundary><Scene /></SceneBoundary>
      </div>
      <div className="grain" aria-hidden="true" />
      <div inert={!booted}>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <Header />
        {children}
        <Footer onBackToTop={() => {
          if (smooth.current) smooth.current.scrollTo(0);
          else window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
        }} />
      </div>
      <Cursor />
      <div ref={transition} className="route-curtain" aria-hidden="true"><span>KINETIX // LAB</span></div>
      <Preloader onComplete={() => setBooted(true)} />
    </NavigationContext.Provider>
  );
}
