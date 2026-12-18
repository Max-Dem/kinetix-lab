import { TransitionLink, Arrow } from "@/components/ui";

export default function NotFound() {
  return <main id="main-content" className="not-found section-pad" tabIndex={-1}><span className="mono">Error / 404</span><h1>OFF THE<br />GRID.</h1><p>This page doesn’t exist.<br />There’s plenty to explore back in the archive.</p><TransitionLink href="/work" className="button button-lime">Back to work <Arrow diagonal /></TransitionLink></main>;
}
