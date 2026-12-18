"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { useTransitionNavigation } from "@/components/experience";
import { useSceneStore } from "@/lib/scene-store";
import { basePath } from "@/lib/site";
import { waveFragment, waveVertex } from "@/lib/shaders";

export function Arrow({ diagonal = false, className = "" }: { diagonal?: boolean; className?: string }) {
  return <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={diagonal ? "M5 19 19 5M5 5h14v14" : "M3 12h17m-7-7 7 7-7 7"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Mark({ className = "" }: { className?: string }) {
  return <svg className={className} width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 0 20.1 11.9 32 16 20.1 20.1 16 32 11.9 20.1 0 16 11.9 11.9Z" fill="currentColor" /><path d="m5 5 11 7 11-7-7 11 7 11-11-7-11 7 7-11Z" fill="currentColor" /></svg>;
}

export function TransitionLink({ href, children, onClick, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children: ReactNode }) {
  const { navigate } = useTransitionNavigation();
  return <Link href={href} {...props} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || props.download || (props.target && props.target !== "_self")) return;
    if (new URL(href, window.location.href).origin !== window.location.origin) return;
    event.preventDefault();
    navigate(href);
  }}>{children}</Link>;
}

export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useSceneStore((state) => state.reducedMotion);
  useEffect(() => {
    const element = ref.current;
    if (!element || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const x = gsap.quickTo(element, "x", { duration: 0.45, ease: "power3.out" });
    const y = gsap.quickTo(element, "y", { duration: 0.45, ease: "power3.out" });
    const move = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      x((event.clientX - bounds.left - bounds.width / 2) * 0.18);
      y((event.clientY - bounds.top - bounds.height / 2) * 0.18);
    };
    const leave = () => { x(0); y(0); };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", leave);
    return () => { element.removeEventListener("pointermove", move); element.removeEventListener("pointerleave", leave); x.tween.kill(); y.tween.kill(); gsap.set(element, { x: 0, y: 0 }); };
  }, [reduced]);
  return <div ref={ref} className={`magnetic ${className}`}>{children}</div>;
}

export function WaveImage({ src, alt, priority = false, className = "", sizes = "(max-width: 767px) 100vw, 60vw" }: { src: string; alt: string; priority?: boolean; className?: string; sizes?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const reduced = useSceneStore((state) => state.reducedMotion);
  useEffect(() => {
    const element = holder.current;
    const source = image.current;
    if (!element || !source || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let renderer: THREE.WebGLRenderer | undefined;
    let geometry: THREE.PlaneGeometry | undefined;
    let material: THREE.ShaderMaterial | undefined;
    let texture: THREE.Texture | undefined;
    let frame = 0;
    let hovered = false;
    let hover = 0;
    let loaded = false;
    const mouse = new THREE.Vector2(0.5, 0.5);
    const start = performance.now();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10);
    camera.position.z = 2.747;
    const release = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      hover = 0;
      loaded = false;
      element.classList.remove("wave-active");
      scene.clear();
      geometry?.dispose(); material?.dispose(); texture?.dispose();
      renderer?.dispose(); renderer?.forceContextLoss(); renderer?.domElement.remove();
      renderer = undefined; material = undefined; geometry = undefined; texture = undefined;
    };
    const resize = () => {
      if (!renderer || !material) return;
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) { hovered = false; release(); return; }
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      material.uniforms.uAspect.value = width / height;
      if (scene.children[0]) scene.children[0].scale.x = width / height;
    };
    const draw = () => {
      frame = 0;
      if (!renderer || !material || !loaded) return;
      if (document.hidden || !element.getClientRects().length) { hovered = false; release(); return; }
      hover = THREE.MathUtils.lerp(hover, hovered ? 1 : 0, 0.12);
      material.uniforms.uHover.value = hover;
      material.uniforms.uTime.value = (performance.now() - start) / 1000;
      renderer.render(scene, camera);
      element.classList.add("wave-active");
      if (hovered || hover > 0.01) frame = requestAnimationFrame(draw);
      else release();
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !source.complete || !source.naturalWidth) return;
      hovered = true;
      if (!renderer) {
        try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" }); }
        catch { hovered = false; return; }
        const activeRenderer = renderer;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.domElement.className = "wave-canvas";
        renderer.domElement.setAttribute("aria-hidden", "true");
        element.appendChild(renderer.domElement);
        texture = new THREE.TextureLoader().load(source.currentSrc, () => {
          if (renderer !== activeRenderer) return;
          loaded = true;
          if (hovered) draw(); else release();
        }, undefined, () => { if (renderer === activeRenderer) release(); });
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        material = new THREE.ShaderMaterial({
          uniforms: { uTexture: { value: texture }, uTime: { value: 0 }, uHover: { value: 0 }, uMouse: { value: mouse }, uAspect: { value: 1 }, uImageAspect: { value: source.naturalWidth / source.naturalHeight } },
          vertexShader: waveVertex, fragmentShader: waveFragment,
        });
        geometry = new THREE.PlaneGeometry(2, 2, 32, 24);
        scene.add(new THREE.Mesh(geometry, material));
        resize();
      } else if (!frame && loaded) draw();
    };
    const leave = () => { hovered = false; };
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      if (rect.width && rect.height) mouse.set((event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height);
    };
    const visibility = () => { if (document.hidden) { hovered = false; release(); } };
    const observer = new ResizeObserver(resize);
    const intersection = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) { hovered = false; release(); } });
    observer.observe(element);
    intersection.observe(element);
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    element.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect(); intersection.disconnect();
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", visibility);
      release();
    };
  }, [src, reduced]);
  return <div ref={holder} className={`wave-image ${className}`}><Image ref={image} src={`${basePath}${src}`} alt={alt} fill sizes={sizes} priority={priority} onLoad={() => window.dispatchEvent(new Event("kinetix:image"))} /></div>;
}

export function SectionHeading({ number, title, children }: { number: string; title: string; children?: ReactNode }) {
  return <div className="section-heading"><div className="section-heading-title"><span className="mono section-number">/{number}</span><h2>{title}</h2></div>{children}</div>;
}
