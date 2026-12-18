"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSceneStore } from "@/lib/scene-store";
import { basePath } from "@/lib/site";
import { Arrow, Magnetic, Mark, SectionHeading } from "@/components/ui";

gsap.registerPlugin(ScrollTrigger);
const manifesto = "We believe the most interesting things happen between disciplines. Between the physical and the digital. Between a good question and an unexpected answer. We’re a small, independent collective of designers, thinkers and creative developers. We don’t have a signature style. We have a shared instinct: make something worth feeling.";
const tasks = ["Brand identity", "Website", "3D / WebGL", "Motion", "Something else"];
const budgets = ["€5–10k", "€10–25k", "€25–50k", "€50k+", "Let’s discuss"];

export function Studio() {
  const manifest = useRef<HTMLParagraphElement>(null);
  const speed = useSceneStore((state) => state.speed);
  const distortion = useSceneStore((state) => state.distortion);
  const color = useSceneStore((state) => state.color);
  const reduced = useSceneStore((state) => state.reducedMotion);
  const unavailable = useSceneStore((state) => state.unavailable);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(manifest.current?.querySelectorAll("span") ?? [], { color: "#f0f0eb", stagger: 0.1, ease: "none", scrollTrigger: { trigger: manifest.current, start: "top 80%", end: "bottom 55%", scrub: 0.6 } });
    });
    return () => media.revert();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    for (const [field, minimum, message] of [["name", 2, "Enter a name with at least 2 non-space characters."], ["message", 20, "Describe your idea in at least 20 characters, excluding surrounding spaces."]] as const) {
      const input = form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
      if (String(data.get(field) ?? "").trim().length < minimum) {
        input.setCustomValidity(message);
        input.reportValidity();
        setStatus("error"); setFeedback(message);
        return;
      }
    }
    if (!selectedTasks.length || !budget) {
      setStatus("error");
      setFeedback(!selectedTasks.length ? "Choose at least one discipline." : "Choose a budget range.");
      form.querySelector<HTMLButtonElement | HTMLInputElement>(!selectedTasks.length ? "#brief-disciplines button" : '[name="budget"]')?.focus();
      return;
    }
    const preparedAt = new Date().toISOString();
    const brief = [
      "KINETIX // LAB — Project brief",
      `Prepared: ${preparedAt}`,
      "",
      `Name: ${String(data.get("name")).trim()}`,
      `Email: ${String(data.get("email")).trim()}`,
      `Company: ${String(data.get("company") ?? "").trim() || "Not specified"}`,
      `Disciplines: ${selectedTasks.join(", ")}`,
      `Budget: ${budget}`,
      "",
      "Project description",
      String(data.get("message")).trim(),
      "",
      "Prepared locally. No information was sent to a server.",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([brief], { type: "text/plain;charset=utf-8" }));
    const download = document.createElement("a");
    download.href = url;
    download.download = `kinetix-brief-${preparedAt.slice(0, 10)}.txt`;
    document.body.appendChild(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("success");
    setFeedback("Your brief is ready for download. Nothing was submitted automatically; share the file with your chosen project contact.");
  };

  const copyBriefLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(`${basePath}/studio/#contact`, window.location.origin).href);
      setCopyStatus("copied");
    } catch { setCopyStatus("error"); }
  };

  return <main id="main-content" className="studio-page" tabIndex={-1}>
    <section className="studio-intro section-pad"><div className="page-kicker mono"><span>Not an agency. An alchemy.</span><span>Independent / Everywhere</span></div><h1><span className="line-mask"><span data-line>CURIOUS MINDS.</span></span><span className="line-mask"><span data-line>SHARED <Mark /></span></span><span className="line-mask"><span data-line>MOMENTUM.</span></span></h1><div className="studio-intro-bottom"><span className="mono">A little about us</span><p>We work where disciplines overlap.<br />That’s where the good stuff starts.</p><Arrow diagonal /></div></section>
    <section className="manifesto-section section-pad"><span className="mono">/01 — A shared instinct</span><p ref={manifest} className="manifesto">{manifesto.split(" ").map((word, i) => <span key={i}>{word} </span>)}</p><div className="studio-values"><div><span className="mono">Our approach</span><p>Question the obvious.</p></div><div><span className="mono">Our process</span><p>Make, break, make better.</p></div><div><span className="mono">Our measure</span><p>Did it make you feel?</p></div></div></section>
    <section id="playground" className="playground section-pad"><SectionHeading number="02" title="Less talk. More play."><span className="mono">A live material experiment</span></SectionHeading><div className="playground-layout"><div className="playground-stage"><span className="mono playground-stage-label">{unavailable ? "WebGL is unavailable on this device." : "Move your pointer. Change the rules."}</span><div className="playground-corner corner-tl" /><div className="playground-corner corner-br" /><span className="mono playground-coordinates">X / ∞<br />Y / YOUR CURIOSITY</span></div><div className="lab-controls"><div className="lab-controls-heading"><Mark /><span className="mono">KINETIX / MATERIAL LAB<br />Experiment no. 001</span></div><h3>Make it<br />your kind of weird.</h3><p>One surface. Infinite personalities.<br />You’re in control.</p><label className="lab-slider"><span className="mono">Rotation speed <output>{speed.toFixed(2)}</output></span><input aria-label="Rotation speed" type="range" min="0" max="1.5" step="0.01" value={speed} disabled={unavailable} onChange={(event) => useSceneStore.getState().setControls({ speed: Number(event.target.value) })} /></label><label className="lab-slider"><span className="mono">Surface distortion <output>{distortion.toFixed(2)}</output></span><input aria-label="Surface distortion" type="range" min="0" max="2" step="0.01" value={distortion} disabled={unavailable} onChange={(event) => useSceneStore.getState().setControls({ distortion: Number(event.target.value) })} /></label><div className="lab-color"><label htmlFor="material-color" className="mono">Material tint</label><div><span className="mono">{color.toUpperCase()}</span><input id="material-color" type="color" value={color} disabled={unavailable} onChange={(event) => useSceneStore.getState().setControls({ color: event.target.value })} /></div></div><div className="lab-swatches" role="group" aria-label="Material color presets">{["#ccff00", "#f0f0eb", "#6d9bff", "#f6a9c4"].map((swatch) => <button key={swatch} aria-label={`Set color ${swatch}`} disabled={unavailable} aria-pressed={color === swatch} style={{ backgroundColor: swatch }} onClick={() => useSceneStore.getState().setControls({ color: swatch })} />)}</div><button className="lab-reset mono" disabled={unavailable} onClick={() => useSceneStore.getState().setControls({ speed: 0.45, distortion: 0.36, color: "#ccff00" })}>↺ Reset experiment</button>{reduced && <p className="mono motion-notice">Reduced motion is on. The material remains still while you adjust it.</p>}</div></div></section>
    <section id="contact" className="contact-section section-pad"><div className="contact-heading"><span className="mono">/03 — A good place to start</span><h2>YOUR NEXT<br />WHAT IF<span className="lime">?</span></h2><p>A half-formed idea. An ambitious brief.<br />Put it into words, then download the file.<br />Share it when you’re ready to start.</p><button className="contact-email" onClick={copyBriefLink} aria-label="Copy the project brief link">{copyStatus === "copied" ? "Brief link copied" : "Copy this brief link"}<Arrow diagonal /></button><span className="mono contact-disclosure" role="status">{copyStatus === "copied" ? "Brief link copied. Share it to start a project inquiry." : copyStatus === "error" ? "Copy is unavailable. You can share this page’s address." : "This GitHub Pages site downloads your brief. Nothing is submitted to a server."}</span></div><form className="brief-form" onSubmit={submit}><fieldset className="brief-fields">
      <div className="form-row"><label>Your name *<input name="name" autoComplete="name" placeholder="Alex Morgan" required minLength={2} maxLength={100} onInput={(event) => event.currentTarget.setCustomValidity("")} aria-describedby="brief-feedback" /></label><label>Email address *<input name="email" type="email" autoComplete="email" placeholder="alex@company.com" required maxLength={254} /></label></div>
      <label>Company / organization<input name="company" autoComplete="organization" placeholder="Who are you building with?" maxLength={150} /></label>
      <fieldset id="brief-disciplines" aria-describedby="brief-feedback"><legend>What are we making? *</legend><div className="form-pills">{tasks.map((task) => <button key={task} type="button" aria-pressed={selectedTasks.includes(task)} className={selectedTasks.includes(task) ? "is-selected" : ""} onClick={() => setSelectedTasks((current) => current.includes(task) ? current.filter((item) => item !== task) : [...current, task])}>{task}<span>{selectedTasks.includes(task) ? "−" : "+"}</span></button>)}</div></fieldset>
      <fieldset><legend>A comfortable budget *</legend><div className="form-pills budget-pills">{budgets.map((item) => <label key={item} className={budget === item ? "is-selected" : ""}><input type="radio" name="budget" value={item} checked={budget === item} onChange={() => setBudget(item)} required /><span>{item}</span></label>)}</div></fieldset>
      <label>A little about your idea *<textarea name="message" placeholder="The ambition, the challenge, the timeline. Start anywhere." required minLength={20} maxLength={5000} rows={3} data-lenis-prevent onInput={(event) => event.currentTarget.setCustomValidity("")} aria-describedby="brief-feedback" /></label>
      <label className="consent-label"><input name="consent" type="checkbox" required /><span>I understand that this brief will download to my device. No information is sent to a server or shared automatically.</span></label>
      <div className="form-bottom"><span className="mono">No pitch decks required.<br />Just a good conversation.</span><Magnetic><button type="submit" className="button button-lime">Download project brief<Arrow diagonal /></button></Magnetic></div>
      </fieldset><p id="brief-feedback" className={`form-feedback ${status}`} role={status === "error" ? "alert" : "status"} aria-live="polite">{feedback}</p>
    </form></section>
  </main>;
}
